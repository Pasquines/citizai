import type { Express } from "express";
import { locationJurisdiction } from "@shared/legislation";
import { requireAuth } from "./middlewares/requireAuth";
import { geocodePlace } from "./weather-now";

// The reader's members of Congress, from official lists only:
// - House: the Clerk's member list (clerk.house.gov), by state and district
// - Senate: the Senate's contact list (senate.gov)
// - District: the Census Bureau geocoder, from the reader's street address,
//   ZIP code or town (most to least precise). No AI.

export const HOUSE_XML = "https://clerk.house.gov/xml/lists/MemberData.xml";
export const SENATE_XML = "https://www.senate.gov/general/contact_information/senators_cfm.xml";
const CENSUS = "https://geocoding.geo.census.gov/geocoder/geographies";
const USER_AGENT = "Citizai (https://citiz.ai, context@pasquines.us)";
const HALF_DAY = 12 * 60 * 60 * 1000;

export type Official = {
  name: string;
  office: string;
  party: string | null;
  phone: string | null;
  website: string | null;
  contactUrl: string | null;
  source: string;
};

export type HouseMember = { stateDistrict: string; postal: string; district: string; name: string; party: string; phone: string };
export type Senator = { name: string; party: string; state: string; phone: string; website: string; contactUrl: string };

const tag = (block: string, name: string) =>
  block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`))?.[1]?.replace(/<!\[CDATA\[|\]\]>/g, "").trim() ?? "";
const decode = (text: string) => text.replace(/&amp;/g, "&").replace(/&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">");

export function parseHouse(xml: string): HouseMember[] {
  return xml.split(/<member>/).slice(1).map(block => ({
    stateDistrict: tag(block, "statedistrict"),
    postal: block.match(/<state postal-code="([A-Z]{2})"/)?.[1] ?? "",
    district: decode(tag(block, "district")),
    name: decode(tag(block, "official-name")),
    party: tag(block, "party"),
    phone: tag(block, "phone"),
  })).filter(member => member.name && member.postal);
}

export function parseSenate(xml: string): Senator[] {
  return xml.split(/<member>/).slice(1).map(block => ({
    name: decode(`${tag(block, "first_name")} ${tag(block, "last_name")}`).trim(),
    party: tag(block, "party"),
    state: tag(block, "state"),
    phone: tag(block, "phone"),
    website: tag(block, "website"),
    contactUrl: tag(block, "email"),
  })).filter(senator => senator.name && senator.state);
}

const cache = new Map<string, { at: number; value: unknown }>();
async function cached<T>(key: string, ttl: number, load: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < ttl) return hit.value as T;
  const value = await load();
  cache.set(key, { at: Date.now(), value });
  return value;
}
export function clearRepresentativesCache() { cache.clear(); }

async function text(url: string, fetchImpl: typeof fetch) {
  const response = await fetchImpl(url, { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error(`${url} returned ${response.status}`);
  return response.text();
}

/** Congressional district number ("8"), or null when the Census geocoder can't place the point. */
export function districtFromCensus(body: any): string | null {
  const geographies = body?.result?.geographies ?? body?.result?.addressMatches?.[0]?.geographies ?? {};
  const key = Object.keys(geographies).find(name => /Congressional Districts/i.test(name));
  const basename = key ? geographies[key]?.[0]?.BASENAME : null;
  return basename ? String(basename) : null;
}

type Basis = "address" | "zip" | "town" | "at-large" | "none";

async function locate(user: { location?: string | null; zipCode?: string | null; streetAddress?: string | null }, fetchImpl: typeof fetch): Promise<{ district: string | null; basis: Basis }> {
  const layers = "benchmark=Public_AR_Current&vintage=Current_Current&layers=all&format=json";
  if (user.streetAddress?.trim() && user.location?.trim()) {
    const address = `${user.streetAddress.trim()}, ${user.location.trim()}${user.zipCode ? ` ${user.zipCode}` : ""}`;
    const body = JSON.parse(await text(`${CENSUS}/onelineaddress?address=${encodeURIComponent(address)}&${layers}`, fetchImpl));
    const district = districtFromCensus(body);
    if (district) return { district, basis: "address" };
  }
  let point: { lat: number; lon: number } | null = null;
  let basis: Basis = "town";
  if (user.zipCode && /^\d{5}$/.test(user.zipCode)) {
    const zip = JSON.parse(await text(`https://api.zippopotam.us/us/${user.zipCode}`, fetchImpl).catch(() => "{}"));
    const place = zip?.places?.[0];
    if (place) { point = { lat: Number(place.latitude), lon: Number(place.longitude) }; basis = "zip"; }
  }
  if (!point && user.location) point = await geocodePlace(user.location, fetchImpl);
  if (!point) return { district: null, basis: "none" };
  const body = JSON.parse(await text(`${CENSUS}/coordinates?x=${point.lon}&y=${point.lat}&${layers}`, fetchImpl));
  return { district: districtFromCensus(body), basis };
}

const AT_LARGE = new Set(["PR", "VI", "GU", "MP", "AS", "DC"]);
const HAS_SENATORS = new Set(["MD", "VA"]);

export async function myOfficials(user: { location?: string | null; zipCode?: string | null; streetAddress?: string | null }, fetchImpl: typeof fetch = fetch) {
  const jurisdiction = locationJurisdiction(user.location);
  if (!jurisdiction || jurisdiction === "us") return { place: null, basis: "none" as Basis, district: null, officials: [] as Official[] };
  const postal = jurisdiction.toUpperCase();
  const house = await cached("house", HALF_DAY, async () => parseHouse(await text(HOUSE_XML, fetchImpl)));
  const officials: Official[] = [];

  if (HAS_SENATORS.has(postal)) {
    const senate = await cached("senate", HALF_DAY, async () => parseSenate(await text(SENATE_XML, fetchImpl)));
    for (const senator of senate.filter(s => s.state === postal)) {
      officials.push({ name: senator.name, office: "US Senator", party: senator.party || null, phone: senator.phone || null,
        website: senator.website || null, contactUrl: senator.contactUrl || null, source: SENATE_XML });
    }
  }

  let basis: Basis = "at-large";
  let district: string | null = null;
  if (AT_LARGE.has(postal)) {
    district = "00";
  } else {
    ({ district, basis } = await locate(user, fetchImpl).catch(() => ({ district: null, basis: "none" as Basis })));
  }
  const member = district
    ? house.find(m => m.postal === postal && (district === "00" ? m.stateDistrict.endsWith("00") : Number(m.stateDistrict.slice(2)) === Number(district)))
    : undefined;
  if (member) {
    const office = /^\d/.test(member.district) ? `US Representative, ${member.district} District`
      : member.district === "At Large" ? "US Representative, At Large" : `US House ${member.district}`;
    officials.push({ name: member.name, office, party: member.party || null, phone: member.phone || null,
      website: null, contactUrl: "https://www.house.gov/representatives/find-your-representative", source: HOUSE_XML });
  }
  return { place: postal, basis, district, officials };
}

export function registerRepresentativesRoute(app: Express) {
  // Uses the reader's saved place; nothing about where they live goes in the URL.
  app.get("/api/officials/mine", requireAuth, async (req, res) => {
    try {
      res.set("Cache-Control", "private, max-age=3600").json(await myOfficials(req.dbUser ?? {}));
    } catch (error) {
      console.error("Officials lookup error:", error);
      res.status(503).json({ error: "Official member lists are unavailable right now." });
    }
  });
}
