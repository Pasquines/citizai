import type { Express } from "express";
import { locationJurisdiction } from "@shared/legislation";
import { requireAuth } from "./middlewares/requireAuth";

// A DC reader's Advisory Neighborhood Commission (ANC), from DC's official sources only. No AI.
// - Address point: DC's Master Address Repository geocoder (DC GIS), from the reader's street address
// - ANC, single-member district (SMD) and commissioner: DC GIS layer "Single Member District - 2023",
//   the data behind OANC's "Locate Your Commissioner" tool
// - Meetings: the Office of ANCs (OANC) meeting calendar, oanc.dc.gov/anc-meetings

export const MAR_GEOCODER = "https://maps2.dcgis.dc.gov/dcgis/rest/services/DCGIS_APPS/DCGIS_MAR/GeocodeServer";
export const SMD_LAYER = "https://maps2.dcgis.dc.gov/dcgis/rest/services/DCGIS_DATA/Administrative_Other_Boundaries_WebMercator/MapServer/55";
export const OANC = "https://oanc.dc.gov";
export const OANC_CALENDAR = `${OANC}/anc-meetings`;
export const ANC_LOCATOR = "https://dcgis.maps.arcgis.com/apps/instant/lookup/index.html?appid=12bb36e8b77a4a8780125e77e990b146";
const USER_AGENT = "Citizai (https://citiz.ai, context@pasquines.us)";
const SIX_HOURS = 6 * 60 * 60 * 1000;

// OANC's taxonomy term for each ANC (the "field_anc_tag_target_id" filter on its calendar), read from
// oanc.dc.gov on Dec. 9, 2026.
export const OANC_TERMS: Record<string, number> = {
  "1A": 18, "1B": 19, "1C": 20, "1D": 21, "1E": 22,
  "2A": 23, "2B": 24, "2C": 25, "2D": 26, "2E": 27, "2F": 28, "2G": 29,
  "3A": 30, "3B": 31, "3C": 32, "3D": 33, "3E": 34, "3F": 35, "3/4G": 36,
  "4A": 37, "4B": 38, "4C": 39, "4D": 40, "4E": 41,
  "5A": 42, "5B": 43, "5C": 44, "5D": 45, "5E": 46, "5F": 47,
  "6A": 48, "6B": 49, "6C": 50, "6D": 51, "6E": 52, "6/8F": 53,
  "7B": 55, "7C": 56, "7D": 57, "7E": 58, "7F": 59,
  "8A": 60, "8B": 61, "8C": 62, "8D": 63, "8E": 64,
};

/** DC GIS calls it "8F"; OANC lists the same commission as "ANC 6/8F" (its "ANCs by Ward" page links it to anc8f.dc.gov). */
export const oancName = (ancId: string) => (ancId === "8F" ? "6/8F" : ancId);

export type AncMeeting = { title: string; start: string; url: string };
export type AncResult =
  | { status: "not-dc" }
  | { status: "needs-address" | "not-found" | "ambiguous"; locatorUrl: string }
  | {
      status: "found";
      smd: string;
      anc: string;
      commissioner: string | null;
      vacant: boolean;
      email: string | null;
      website: string | null;
      updated: string | null;
      matchedAddress: string;
      meetings: AncMeeting[] | null;
      calendarUrl: string;
      locatorUrl: string;
    };

const cache = new Map<string, { at: number; value: unknown }>();
async function cached<T>(key: string, ttl: number, load: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < ttl) return hit.value as T;
  const value = await load();
  cache.set(key, { at: Date.now(), value });
  return value;
}
export function clearAncCache() { cache.clear(); }

async function get(url: string, fetchImpl: typeof fetch) {
  const response = await fetchImpl(url, { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error(`${url} returned ${response.status}`);
  return response.text();
}

/** The MAR geocoder misreads a trailing city, state or ZIP ("…, Washington, DC 20004"), so drop them. */
export function cleanStreetAddress(raw: string): string {
  let address = raw.trim();
  let previous;
  do {
    previous = address;
    address = address.replace(/[,\s]+(?:\d{5}(?:-\d{4})?|d\.?\s?c\.?|district of columbia|washington|usa|united states)[.,\s]*$/i, "").trim();
  } while (address !== previous);
  return address;
}

type Candidate = { score: number; location: { x: number; y: number }; attributes: { Addr_type?: string; Match_addr?: string } };

/** The address point, or why there isn't one. Same top score for two addresses (e.g. no NW/NE/SE/SW) is ambiguous. */
export function pickCandidate(body: any): { x: number; y: number; matched: string } | "not-found" | "ambiguous" {
  const candidates: Candidate[] = (body?.candidates ?? [])
    .filter((c: Candidate) => ["PointAddress", "StreetAddress"].includes(c.attributes?.Addr_type ?? "") && c.score >= 90)
    .sort((a: Candidate, b: Candidate) => b.score - a.score);
  const [top, next] = candidates;
  if (!top) return "not-found";
  if (next && next.score === top.score && next.attributes.Match_addr !== top.attributes.Match_addr) return "ambiguous";
  return { x: top.location.x, y: top.location.y, matched: top.attributes.Match_addr ?? "" };
}

/** DC GIS publishes most names in capitals; show "THOMAS S. LEE" as "Thomas S. Lee". Words already in mixed case stay as published. */
export function displayName(raw: string): string {
  return raw.trim().split(/\s+/).map(word => {
    if (/[a-z]/.test(word)) return word;
    return word.toLowerCase()
      .replace(/(^|[-'"(.])([a-z])/g, (_, before: string, letter: string) => before + letter.toUpperCase())
      .replace(/^(["(]?)Mc([a-z])/, (_, before: string, letter: string) => `${before}Mc${letter.toUpperCase()}`);
  }).join(" ");
}

const EMAIL = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/;

export function smdFromGis(body: any) {
  const row = body?.features?.[0]?.attributes;
  if (!row?.SMD_ID || !row?.ANC_ID) return null;
  const name = typeof row.REP_NAME === "string" ? row.REP_NAME.trim() : "";
  const vacant = !name || /^vacant$/i.test(name);
  const email = typeof row.EMAIL === "string" && EMAIL.test(row.EMAIL.trim()) ? row.EMAIL.trim() : null;
  const website = typeof row.WEB_URL === "string" && /^https?:\/\/\S+$/i.test(row.WEB_URL.trim()) ? row.WEB_URL.trim() : null;
  return {
    smd: String(row.SMD_ID),
    anc: String(row.ANC_ID),
    commissioner: vacant ? null : displayName(name),
    vacant,
    email,
    website,
    updated: typeof row.EDITED === "number" ? new Date(row.EDITED).toISOString() : null,
  };
}

const decodeEntities = (text: string) =>
  text.replace(/&#0?39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

/** Every event on OANC's calendar page (a Drupal FullCalendar view; the events sit in its settings JSON). */
export function parseOancCalendar(html: string): AncMeeting[] {
  const json = html.match(/data-drupal-selector="drupal-settings-json">([\s\S]*?)<\/script>/)?.[1];
  if (!json) throw new Error("OANC calendar: settings not found");
  const options = JSON.parse(JSON.parse(json).fullCalendarView[0].calendar_options);
  return (options.events ?? [])
    .filter((e: any) => typeof e.title === "string" && typeof e.start === "string" && typeof e.url === "string")
    .map((e: any) => ({ title: decodeEntities(e.title).trim(), start: e.start, url: new URL(e.url, OANC).toString() }));
}

/** Today's date in DC ("2026-12-09"). OANC's start times are DC local time with no offset. */
export const todayInDC = (now = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);

export function upcomingFor(events: AncMeeting[], ancId: string, today: string, limit = 3): AncMeeting[] {
  const name = oancName(ancId).replace(/[/]/g, "\\/");
  const pattern = new RegExp(`\\bANC\\s*${name}\\b`, "i");
  return events
    .filter(e => pattern.test(e.title) && e.start.slice(0, 10) >= today)
    .sort((a, b) => a.start.localeCompare(b.start))
    .slice(0, limit);
}

export const calendarUrl = (ancId: string) => {
  const term = OANC_TERMS[oancName(ancId)];
  return term ? `${OANC_CALENDAR}?field_anc_tag_target_id=${term}` : OANC_CALENDAR;
};

export async function myAnc(user: { location?: string | null; streetAddress?: string | null }, fetchImpl: typeof fetch = fetch, now = new Date()): Promise<AncResult> {
  if (locationJurisdiction(user.location) !== "dc") return { status: "not-dc" };
  const street = user.streetAddress ? cleanStreetAddress(user.streetAddress) : "";
  if (!street) return { status: "needs-address", locatorUrl: ANC_LOCATOR };

  const geocoded = JSON.parse(await get(`${MAR_GEOCODER}/findAddressCandidates?SingleLine=${encodeURIComponent(street)}&outSR=4326&maxLocations=3&outFields=Addr_type,Match_addr&f=json`, fetchImpl));
  const point = pickCandidate(geocoded);
  if (point === "not-found" || point === "ambiguous") return { status: point, locatorUrl: ANC_LOCATOR };

  const gis = JSON.parse(await get(`${SMD_LAYER}/query?geometry=${point.x},${point.y}&geometryType=esriGeometryPoint&inSR=4326&spatialRel=esriSpatialRelIntersects&outFields=SMD_ID,ANC_ID,REP_NAME,EMAIL,WEB_URL,EDITED&returnGeometry=false&f=json`, fetchImpl));
  const smd = smdFromGis(gis);
  if (!smd) return { status: "not-found", locatorUrl: ANC_LOCATOR };

  // The calendar sits behind Cloudflare; if it can't be read, the reader still gets the link to it.
  const events = await cached("oanc-calendar", SIX_HOURS, async () => parseOancCalendar(await get(OANC_CALENDAR, fetchImpl))).catch(error => {
    console.warn("OANC calendar unavailable:", error instanceof Error ? error.message : error);
    return null;
  });

  return {
    status: "found",
    ...smd,
    matchedAddress: point.matched,
    meetings: events ? upcomingFor(events, smd.anc, todayInDC(now)) : null,
    calendarUrl: calendarUrl(smd.anc),
    locatorUrl: ANC_LOCATOR,
  };
}

export function registerDcAncRoute(app: Express) {
  // Uses the reader's saved street address; nothing about where they live goes in the URL.
  app.get("/api/anc/mine", requireAuth, async (req, res) => {
    try {
      // no-store: a reader who fixes their address should see the new answer right away.
      res.set("Cache-Control", "private, no-store").json(await myAnc(req.dbUser ?? {}));
    } catch (error) {
      console.error("ANC lookup error:", error);
      res.status(503).json({ error: "DC's ANC data is unavailable right now.", locatorUrl: ANC_LOCATOR });
    }
  });
}
