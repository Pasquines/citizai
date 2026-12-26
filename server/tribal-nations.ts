import type { Express } from "express";
import { requireAuth } from "./middlewares/requireAuth";
import { fold, placeReader, type Geographies } from "./local-government";
import { locationJurisdiction } from "@shared/legislation";

// Tribal nations for DC, Maryland and Virginia readers. Everything comes from official sources:
// - US Census Bureau maps: whether the center of the reader's town is in a tribal area.
// - BIA Tribal Leaders Directory (public ArcGIS feature service): tribal governments and their contacts.
// - Virginia and Maryland state pages: tribes recognized by the state only.
// Nothing is asked about the reader's membership or identity.

type Fetch = typeof fetch;
const USER_AGENT = "Citizai (https://citiz.ai, context@pasquines.us)";
const DAY = 24 * 60 * 60 * 1000;

export const TRIBAL_SOURCES = {
  directory: "https://www.bia.gov/service/tribal-leaders-directory",
  directoryData: "https://services1.arcgis.com/UxqqIfhng71wUT9x/arcgis/rest/services/TribalLeadership_Directory/FeatureServer/0/query",
  federalList: "https://www.govinfo.gov/content/pkg/FR-2026-01-30/html/2026-01899.htm",
  virginia: "https://www.commonwealth.virginia.gov/virginia-indians/",
  maryland: "https://2025mdmanual.msa.maryland.gov/msa/mdmanual/01glance/native/html/00list.html",
} as const;

export type TribalPlace = "dc" | "md" | "va";
const STATE_NAME: Record<TribalPlace, string> = { dc: "District of Columbia", md: "Maryland", va: "Virginia" };

/** Census Geocoder layer names (they match TIGERweb's AIANNHA layers) and how the card names each kind of area. */
const AREA_LAYERS: Array<[string, string, string]> = [
  ["Federal American Indian Reservations", "Federal reservation", "Reserva federal"],
  ["Off-Reservation Trust Lands", "Off-reservation trust land", "Tierra en fideicomiso fuera de reserva"],
  ["State American Indian Reservations", "State reservation", "Reserva estatal"],
  ["Hawaiian Home Lands", "Hawaiian home land", "Tierra de hogares hawaianos"],
  ["Alaska Native Village Statistical Areas", "Alaska Native village statistical area", "Área estadística de aldea nativa de Alaska"],
  ["Oklahoma Tribal Statistical Areas", "Oklahoma tribal statistical area", "Área estadística tribal de Oklahoma"],
  ["State Designated Tribal Statistical Areas", "State-designated tribal statistical area", "Área estadística tribal designada por el estado"],
  ["Tribal Designated Statistical Areas", "Tribal-designated statistical area", "Área estadística designada por la tribu"],
  ["American Indian Joint-Use Areas", "Joint-use area", "Área de uso conjunto"],
];

/**
 * Tribes recognized by the state but not federally. Virginia: the Secretary of the Commonwealth's list
 * (tribes without the federal-recognition mark). Maryland: the Maryland Manual (no federally recognized tribes live in Maryland).
 */
export const STATE_ONLY_TRIBES: Partial<Record<TribalPlace, { names: string[]; source: { label: string; labelEs: string; url: string } }>> = {
  va: {
    names: ["Mattaponi", "Cheroenhaka (Nottoway)", "Nottoway of Virginia", "Patawomeck"],
    source: { label: "Virginia Secretary of the Commonwealth", labelEs: "Secretaría del Commonwealth de Virginia", url: TRIBAL_SOURCES.virginia },
  },
  md: {
    names: ["Piscataway Indian Nation", "Piscataway Conoy Tribe", "Accohannock Tribe"],
    source: { label: "Maryland Manual", labelEs: "Maryland Manual", url: TRIBAL_SOURCES.maryland },
  },
};

export type DirectoryTribe = {
  name: string; shortName: string | null; state: string | null;
  leader: string | null; title: string | null;
  email: string | null; phone: string | null; website: string | null;
};
export type TribalArea = { name: string; kind: string; tribe: string | null };
export type TribalNations =
  | { status: "not-covered" }
  | {
    status: "found"; place: TribalPlace; state: string;
    located: boolean; basis: "town" | "zip" | null; areas: TribalArea[];
    tribes: DirectoryTribe[] | null;
    stateOnly: { names: string[]; source: { label: string; url: string } } | null;
  };

const clean = (value: unknown) => typeof value === "string" && value.trim() && value.trim() !== "null" ? value.trim().replace(/\s+/g, " ") : null;
const EMAIL = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/;
const firstEmail = (value: unknown) => clean(value)?.split(/[;,\s]+/).find(part => EMAIL.test(part)) ?? null;
const httpsUrl = (value: unknown) => {
  const text = clean(value);
  if (!text) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch { return null; }
};

/** One directory row → the card's fields. Middle names are left out: the directory's are sometimes partial ("R,"). */
export function directoryTribe(row: Record<string, unknown>): DirectoryTribe | null {
  const name = clean(row.tribefullname);
  if (!name) return null;
  const leader = [clean(row.firstname), clean(row.lastname), clean(row.suffix)].filter(Boolean).join(" ") || null;
  return {
    name, shortName: clean(row.tribeshortname), state: clean(row.state),
    leader, title: clean(row.jobtitle),
    email: firstEmail(row.email), phone: clean(row.phone), website: httpsUrl(row.website),
  };
}

let directoryCache: { at: number; tribes: DirectoryTribe[] } | null = null;
export function clearTribalDirectoryCache() { directoryCache = null; }

/** The whole BIA directory (about 600 rows), kept for a day; BIA updates it weekly. */
export async function tribalDirectory(fetchImpl: Fetch = fetch): Promise<DirectoryTribe[]> {
  if (directoryCache && Date.now() - directoryCache.at < DAY) return directoryCache.tribes;
  const fields = "tribefullname,tribeshortname,state,firstname,lastname,suffix,jobtitle,email,phone,website";
  const rows: Record<string, unknown>[] = [];
  for (let offset = 0; offset < 5000; offset += 1000) {
    const url = `${TRIBAL_SOURCES.directoryData}?where=1%3D1&outFields=${fields}&returnGeometry=false&orderByFields=tribefullname&resultOffset=${offset}&resultRecordCount=1000&f=json`;
    const response = await fetchImpl(url, { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(20000) });
    if (!response.ok) throw new Error(`BIA directory returned ${response.status}`);
    const body = await response.json() as { features?: Array<{ attributes?: Record<string, unknown> }>; exceededTransferLimit?: boolean; error?: unknown };
    if (body.error || !Array.isArray(body.features)) throw new Error("BIA directory returned no rows");
    rows.push(...body.features.map(feature => feature.attributes ?? {}));
    if (!body.exceededTransferLimit) break;
  }
  const seen = new Set<string>();
  const tribes = rows.map(directoryTribe).filter((tribe): tribe is DirectoryTribe => {
    if (!tribe || seen.has(tribe.name)) return false;
    seen.add(tribe.name);
    return true;
  });
  directoryCache = { at: Date.now(), tribes };
  return tribes;
}

// Words that don't tell tribes apart when matching a Census area's name to a directory entry.
const GENERIC = new Set(["tribe", "tribes", "indian", "indians", "nation", "nations", "of", "the", "inc", "division", "band", "community", "and"]);
const tokens = (text: string) => fold(text).replace(/[^a-z0-9]+/g, " ").split(" ").filter(word => word && !GENERIC.has(word));

/**
 * The directory tribe a Census area is named for, if exactly one fits: every distinguishing word of the tribe's
 * short name must appear in the area's name, and the tribe with the most such words wins
 * ("Eastern Chickahominy TDSA" → Chickahominy—Eastern Division, not Chickahominy). Ties match nothing.
 */
export function tribeForArea(areaName: string, tribes: DirectoryTribe[]): DirectoryTribe | null {
  const area = new Set(tokens(areaName));
  let best: DirectoryTribe | null = null, bestScore = 0, tie = false;
  for (const tribe of tribes) {
    const words = tokens(tribe.shortName ?? tribe.name);
    if (!words.length || !words.every(word => area.has(word))) continue;
    if (words.length > bestScore) { best = tribe; bestScore = words.length; tie = false; }
    else if (words.length === bestScore && best?.name !== tribe.name) tie = true;
  }
  return tie ? null : best;
}

/** Tribal areas at the reader's point, from the Census Geocoder's response. */
export function tribalAreas(geographies: Geographies, language?: string | null): Array<{ name: string; kind: string }> {
  const areas: Array<{ name: string; kind: string }> = [];
  for (const [layerName, kind, kindEs] of AREA_LAYERS) {
    for (const feature of geographies[layerName] ?? []) {
      const name = clean(feature.NAME);
      if (name) areas.push({ name, kind: language === "es" ? kindEs : kind });
    }
  }
  return areas;
}

export async function myTribalNations(
  user: { location?: string | null; zipCode?: string | null; language?: string | null },
  fetchImpl: Fetch = fetch,
): Promise<TribalNations> {
  const place = locationJurisdiction(user.location);
  if (place !== "dc" && place !== "md" && place !== "va") return { status: "not-covered" };
  const state = STATE_NAME[place];
  const [placed, directory] = await Promise.all([
    placeReader(user, fetchImpl).catch(() => null),
    tribalDirectory(fetchImpl).catch(() => null),
  ]);
  const found = placed ? tribalAreas(placed.geographies, user.language) : [];
  const areas = found.map(area => ({ ...area, tribe: directory ? tribeForArea(area.name, directory)?.name ?? null : null }));
  const inState = directory?.filter(tribe => tribe.state === state) ?? null;
  // A tribe whose area the reader is in, with its office in another state, is listed too.
  const named = directory?.filter(tribe => areas.some(area => area.tribe === tribe.name) && tribe.state !== state) ?? [];
  return {
    status: "found", place, state,
    located: Boolean(placed), basis: placed?.basis ?? null, areas,
    tribes: inState ? [...inState, ...named] : null,
    stateOnly: STATE_ONLY_TRIBES[place]
      ? { names: STATE_ONLY_TRIBES[place]!.names, source: { label: user.language === "es" ? STATE_ONLY_TRIBES[place]!.source.labelEs : STATE_ONLY_TRIBES[place]!.source.label, url: STATE_ONLY_TRIBES[place]!.source.url } }
      : null,
  };
}

export function registerTribalNationsRoute(app: Express) {
  // Uses the reader's saved town and ZIP code; nothing about where they live goes in the URL.
  app.get("/api/tribal-nations/mine", requireAuth, async (req, res) => {
    try {
      res.set("Cache-Control", "private, no-store").json(await myTribalNations(req.dbUser ?? {}));
    } catch (error) {
      console.error("Tribal nations lookup error:", error);
      res.status(503).json({ error: "Tribal nations sources are unavailable right now." });
    }
  });
}
