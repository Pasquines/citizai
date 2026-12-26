import type { Express } from "express";
import { locationJurisdiction } from "@shared/legislation";
import { requireAuth } from "./middlewares/requireAuth";
import { geocodePlace } from "./weather-now";

// Local government for territory readers, from official sources only. No AI.
// Where to look comes from the US Census Bureau's geographies for the center of the reader's
// town (or ZIP code). Who holds office and what's coming up comes from each government's own site:
// - Puerto Rico: Senate (senado.pr.gov), House (camara.pr.gov), State Elections Commission 2024 results (CEE)
// - Guam: Mayors' Council of Guam directory and its meetings page, Guam Legislature calendar
// - US Virgin Islands: Legislature of the Virgin Islands (legvi.org)
// - Northern Mariana Islands: Commonwealth Legislature (cnmileg.net), mayors' offices and the Commonwealth Election Commission
// - American Samoa: the Fono's members as listed by the American Samoa Government, and the Election Office's 2026 results
// Each source is read on its own: one that fails leaves a link, not a gap filled by guesswork.

type Fetch = typeof fetch;
const USER_AGENT = "Citizai (https://citiz.ai, context@pasquines.us)";
const CENSUS = "https://geocoding.geo.census.gov/geocoder/geographies/coordinates";
const HOUR = 60 * 60 * 1000;

export const SOURCES = {
  senado: "https://senado.pr.gov",
  senadores: "https://senado.pr.gov/senadores",
  camara: "https://www.camara.pr.gov/representante/",
  ceeMayors: "https://elecciones2024.ceepur.org/Escrutinio_General_123/data/ALCALDES_Municipios.xml",
  ceeMayorsPage: "https://elecciones2024.ceepur.org/Escrutinio_General_123/index.html#es/default/ALCALDES_Municipios.xml",
  mcogDirectory: "https://mcog.guam.gov/directory",
  mcogMeetings: "https://go.opengovguam.com/meetings_list/mcog",
  guamLegislature: "https://guamlegislature.gov/",
  guamSenators: "https://guamlegislature.gov/senators-2/",
  guamCalendar: "https://guamlegislature.gov/calendar/",
  legvi: "https://legvi.org/",
  legviEvents: "https://legvi.org/events/feed/",
  legviCalendars: "https://legvi.org/calendars/",
  cnmileg: "https://www.cnmileg.net/",
  cnmilegHouse: "https://www.cnmileg.net/house.asp",
  cnmilegSenate: "https://www.cnmileg.net/senate.asp",
  cnmilegCalendar: "https://www.cnmileg.net/calendar.asp",
  cnmiResults2026: "https://www.votecnmi.gov.mp/general-election-2026.php",
  cnmiConstitution: "https://cnmilaw.gov/constitution",
  asFono: "https://www.americansamoa.gov/fono",
  asFonoSite: "https://www.asfono.gov/",
  asResults2026: "https://www.aselectionoffice.gov/2026-election-results",
  asCodeTitle2: "https://www.americansamoa.gov/_files/ugd/4bfff9_5be260ce552146cc9fd4a58ec822aaee.pdf",
} as const;

export type LocalParty = { short: string; name: string; color: string | null };
export type LocalPerson = { name: string; role: string; email: string | null; phone: string | null; url: string | null; party?: LocalParty | null };
export type LocalMeeting = { title: string; date: string; time: string | null; where: string | null; url: string | null };
export type LocalSource = { label: string; url: string };
export type LocalSection = { id: string; heading: string; people: LocalPerson[]; note: string | null; source: LocalSource; also?: LocalSource | null; unavailable: boolean };
export type LocalMeetings = { id: string; heading: string; items: LocalMeeting[] | null; source: LocalSource };
export type Territory = "pr" | "gu" | "vi" | "mp" | "as";
/** English or Spanish text for the reader's language. */
export type T = (english: string, spanish: string) => string;
export const translator = (language?: string | null): T => (english, spanish) => language === "es" ? spanish : english;
export type LocalGovernment =
  | { status: "not-territory" }
  | { status: "needs-place"; territory: Territory }
  | { status: "found"; territory: Territory; place: string; basis: "town" | "zip"; sections: LocalSection[]; meetings: LocalMeetings[] };

// ── Shared helpers ──────────────────────────────────────────────────────────

const cache = new Map<string, { at: number; value: unknown }>();
async function cached<T>(key: string, ttl: number, load: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < ttl) return hit.value as T;
  const value = await load();
  cache.set(key, { at: Date.now(), value });
  return value;
}
export function clearLocalGovernmentCache() { cache.clear(); }

/** Map over items a few at a time, to be gentle with small government sites. */
async function inBatches<T, R>(items: T[], size: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = [];
  for (let i = 0; i < items.length; i += size) out.push(...await Promise.all(items.slice(i, i + size).map(fn)));
  return out;
}

async function get(url: string, fetchImpl: Fetch, encoding?: "latin1") {
  const response = await fetchImpl(url, { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error(`${url} returned ${response.status}`);
  if (encoding) return new TextDecoder(encoding).decode(await response.arrayBuffer());
  return response.text();
}

const NAMED: Record<string, string> = {
  amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " ", ndash: "–", mdash: "—", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”",
  aacute: "á", eacute: "é", iacute: "í", oacute: "ó", uacute: "ú", ntilde: "ñ", uuml: "ü",
  Aacute: "Á", Eacute: "É", Iacute: "Í", Oacute: "Ó", Uacute: "Ú", Ntilde: "Ñ", Uuml: "Ü", aring: "å", Aring: "Å",
};
export function decodeHtml(text: string): string {
  return text
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(Number(dec)))
    .replace(/&([a-z]+);/gi, (whole, name: string) => NAMED[name] ?? whole);
}
const stripTags = (html: string) => decodeHtml(html.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
/** Lower case, no accents, no apostrophes or primes: "Talo′fo′fo′" and "Talo'fo'fo" compare equal. */
export const fold = (text: string) =>
  text.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/['’′`]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
const EMAIL = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/;
const validEmail = (value: string | null | undefined, domain?: RegExp) =>
  value && EMAIL.test(value.trim()) && (!domain || domain.test(value.trim())) ? value.trim() : null;

const TIME_ZONE: Record<Territory, string> = { pr: "America/Puerto_Rico", gu: "Pacific/Guam", vi: "America/St_Thomas", mp: "Pacific/Saipan", as: "Pacific/Pago_Pago" };
export const todayIn = (territory: Territory, now = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE[territory], year: "numeric", month: "2-digit", day: "2-digit" }).format(now);

// ── Where the reader is ─────────────────────────────────────────────────────

export type Geographies = Record<string, Array<Record<string, unknown>>>;
/** The first match for a Census layer, by name pattern (layer names carry a year, e.g. "2026 State Legislative Districts - Upper"). */
export function layer(geographies: Geographies, pattern: RegExp): Record<string, unknown> | null {
  const key = Object.keys(geographies).find(name => pattern.test(name));
  return key ? geographies[key]?.[0] ?? null : null;
}

export async function placeReader(user: { location?: string | null; zipCode?: string | null }, fetchImpl: Fetch) {
  // Town first: these lookups are about the municipality or village, and a ZIP code can span several.
  let point = user.location ? await geocodePlace(user.location, fetchImpl).catch(() => null) : null;
  let basis: "town" | "zip" = "town";
  if (!point && user.zipCode && /^\d{5}$/.test(user.zipCode)) {
    const zip = JSON.parse(await get(`https://api.zippopotam.us/us/${user.zipCode}`, fetchImpl).catch(() => "{}"));
    const place = zip?.places?.[0];
    if (place) { point = { lat: Number(place.latitude), lon: Number(place.longitude) }; basis = "zip"; }
  }
  if (!point) return null;
  const body = JSON.parse(await get(`${CENSUS}?x=${point.lon}&y=${point.lat}&benchmark=Public_AR_Current&vintage=Current_Current&layers=all&format=json`, fetchImpl));
  const geographies: Geographies = body?.result?.geographies ?? {};
  return { geographies, basis };
}

// ── Puerto Rico ─────────────────────────────────────────────────────────────

/** Senatorial districts as numbered and named on the State Elections Commission's (CEE) district map. */
export const PR_SENATE_DISTRICTS: Record<number, { roman: string; name: string }> = {
  1: { roman: "I", name: "San Juan" }, 2: { roman: "II", name: "Bayamón" }, 3: { roman: "III", name: "Arecibo" },
  4: { roman: "IV", name: "Mayagüez" }, 5: { roman: "V", name: "Ponce" }, 6: { roman: "VI", name: "Guayama" },
  7: { roman: "VII", name: "Humacao" }, 8: { roman: "VIII", name: "Carolina" },
};

export type PrRepresentative = { name: string; role: string | null; district: number | null; area: string; email: string | null; phone: string | null; profile: string | null };

/** camara.pr.gov/representante/: each member is an h2 name, an optional h4 role, "Distrito:", the district, email and phone. */
export function parseCamara(html: string): PrRepresentative[] {
  const lines = decodeHtml(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, "")
    .replace(/<a[^>]+href="([^"]*\/team\/[^"]+)"[^>]*>/g, "\n@team $1\n")
    .replace(/<(h2|h4)[^>]*>/g, "\n@$1 ").replace(/<[^>]+>/g, "\n"))
    .split("\n").map(line => line.replace(/\s+/g, " ").trim()).filter(Boolean);
  const members = new Map<string, PrRepresentative>();
  lines.forEach((line, index) => {
    if (line !== "Distrito:") return;
    let start = index - 1;
    while (start >= 0 && !lines[start].startsWith("@h2 ")) start--;
    if (start < 0) return;
    const name = lines[start].slice(4).trim();
    const role = lines.slice(start + 1, index).find(l => l.startsWith("@h4 "))?.slice(4).trim() ?? null;
    const area = lines[index + 1] ?? "";
    const after = [];
    for (let k = index + 2; k < lines.length && !lines[k].startsWith("@h2 ") && after.length < 3; k++) after.push(lines[k]);
    const number = area.match(/^(\d{1,2})\s*[–-]/)?.[1];
    let link = start - 1;
    while (link >= 0 && !lines[link].startsWith("@team ") && lines[link] !== "Distrito:") link--;
    const profile = link >= 0 && lines[link].startsWith("@team ") ? lines[link].slice(6).trim() : null;
    if (!name || members.has(name)) return;
    members.set(name, {
      name, role,
      district: number ? Number(number) : null,
      area,
      email: validEmail(after.find(l => l.includes("@")), /@camara\.pr\.gov$/i),
      phone: after.find(l => /\d{3}[\s.-]?\d{4}/.test(l) && !l.includes("@")) ?? null,
      profile,
    });
  });
  return [...members.values()];
}

/** Profile links, names and parties on senado.pr.gov/senadores. */
export function parseSenadoList(html: string): Array<{ name: string; path: string; party: string | null }> {
  const list = html.slice(Math.max(0, html.indexOf("senadores-lista")));
  return [...list.matchAll(/<a[^>]+href="(\/[^"#?]+)"[^>]*>([\s\S]*?)<\/a>/g)]
    .map(m => ({
      path: m[1],
      name: stripTags(m[2].match(/<h3>([\s\S]*?)<\/h3>/)?.[1] ?? "").replace(/^Hon\.\s*/, ""),
      party: [...m[2].matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map(p => stripTags(p[1])).find(t => /^(Partido\b|Independiente$)/i.test(t)) ?? null,
    }))
    .filter((s, i, all) => s.name && all.findIndex(o => o.path === s.path) === i);
}

/** "Partido: PPD" on a representative's camara.pr.gov profile. */
export const camaraParty = (html: string) => stripTags(html).match(/Partido:\s*([A-Z]{2,4}|Independiente)\b/)?.[1] ?? null;

/** A senator's district from their profile ("Senadora por el Distrito de Arecibo"), "at-large" ("Acumulación"), or null. */
export function senadoProfile(html: string): { district: number | "at-large" | null; email: string | null } {
  const text = stripTags(html);
  const names = Object.entries(PR_SENATE_DISTRICTS);
  const match = text.match(/Senador[a]?\s+(?:por\s+)?(?:el\s+)?Distrito\s+(?:de\s+)?([A-Za-zÁÉÍÓÚÑÜáéíóúñü ]+?)(?=\s+(?:Partido|Independiente)|$)/i);
  let district: number | "at-large" | null = null;
  if (match) {
    const found = names.find(([, d]) => fold(match[1]).startsWith(fold(d.name)));
    if (found) district = Number(found[0]);
  }
  if (district === null && /Senador[a]?\s+(?:por\s+)?Acumulaci[oó]n/i.test(text)) district = "at-large";
  return { district, email: validEmail(text.match(/[\w.+-]+@senado\.pr\.gov\b/i)?.[0] ?? null) };
}

export type CeeParty = { name: string; short: string; color: string | null };
/** CEE's 2024 final count of the mayoral races: the most-voted candidate in each municipality, and each party's
 * initials and color as CEE shows them. */
export function parseCeeMayors(xml: string): { updated: string | null; byMunicipality: Map<string, { name: string; party: string }>; parties: CeeParty[] } {
  const byMunicipality = new Map<string, { name: string; party: string }>();
  const parties = new Map<string, CeeParty>();
  for (const group of xml.split("<group>").slice(1)) {
    const municipality = group.match(/<description><es>([^<]+)<\/es>/)?.[1]?.trim();
    const options = [...group.matchAll(/<option>([\s\S]*?)<\/option>/g)].map(m => ({
      name: m[1].match(/<name><es>([^<]+)<\/es>/)?.[1]?.replace(/\s+/g, " ").trim() ?? "",
      party: m[1].match(/<pe><es>([^<]+)<\/es>/)?.[1]?.trim() ?? "",
      short: m[1].match(/<peini><es>([^<]+)<\/es>/)?.[1]?.trim() ?? "",
      color: m[1].match(/<pecolor>(#[0-9A-Fa-f]{6})<\/pecolor>/)?.[1] ?? null,
      votes: Number(m[1].match(/<votes>(\d+)<\/votes>/)?.[1] ?? NaN),
    })).filter(o => o.name && Number.isFinite(o.votes)).sort((a, b) => b.votes - a.votes);
    for (const o of options) if (o.party && o.short && !parties.has(o.short)) parties.set(o.short, { name: o.party, short: o.short, color: o.color });
    // A tie at the top can't be called from the count alone; leave it out.
    if (municipality && options[0] && options[0].votes !== options[1]?.votes) {
      byMunicipality.set(fold(municipality), { name: options[0].name, party: options[0].party });
    }
  }
  return { updated: xml.match(/<date>([^<]+)<\/date>/)?.[1]?.trim() ?? null, byMunicipality, parties: [...parties.values()] };
}

/** A party by full name ("Partido Nuevo Progresista") or initials ("PNP"), with CEE's color; independents get no color. */
export function partyBadge(label: string | null | undefined, parties: CeeParty[]): LocalParty | null {
  if (!label) return null;
  if (/^independiente$/i.test(label.trim())) return { short: "IND", name: "Independiente", color: null };
  const found = parties.find(p => p.short === label.trim().toUpperCase() || fold(p.name) === fold(label));
  return found ? { short: found.short, name: found.name, color: found.color } : null;
}

/** Mayors who changed after the 2024 election, each checked against CEE and news reports on Dec. 9, 2026.
 * CEE lists special elections at ceepur.org/eventoscee; a party can also fill a vacancy without one (Dorado). */
export const PR_MAYOR_CHANGES: Array<{ municipality: string; name: string; party: string; since: string; roleEs: string; note: string; noteEs: string; source: LocalSource; also: LocalSource | null }> = [
  {
    municipality: "Gurabo", name: "Vimarie Peña Dávila", party: "PNP", since: "August 2025", roleEs: "Alcaldesa desde agosto de 2025",
    note: "Chosen in a special election in August 2025, after Mayor Rosachely Rivera Santana left the post.",
    noteEs: "Elegida en una elección especial en agosto de 2025, después de que la alcaldesa Rosachely Rivera Santana dejara el cargo.",
    source: { label: "CEE, Gurabo special election 2025", url: "https://gurabo2025.ceepur.org/" },
    also: { label: "Metro Puerto Rico", url: "https://www.metro.pr/noticias/2025/08/20/vimarie-pena-davila-comienza-oficialmente-sus-funciones-como-alcaldesa-de-gurabo/" },
  },
  {
    municipality: "Dorado", name: "Aníbal José Torres", party: "PPD", since: "October 2025", roleEs: "Alcalde desde octubre de 2025",
    note: "Became mayor after the death of Mayor Carlos López Rivera. The PPD canceled its special election because no one else filed.",
    noteEs: "Llegó a la alcaldía tras la muerte del alcalde Carlos López Rivera. El PPD canceló su elección especial porque nadie más se postuló.",
    source: { label: "Metro Puerto Rico", url: "https://www.metro.pr/noticias/2025/10/29/anibal-jose-torres-se-convierte-oficialmente-en-el-alcalde-de-dorado" },
    also: null,
  },
  {
    municipality: "Cataño", name: "Hiram Torres Montalvo", party: "PNP", since: "October 2026", roleEs: "Alcalde desde octubre de 2026",
    note: "Chosen in a special election on Sept. 27, 2026, and sworn in Oct. 17, 2026.",
    noteEs: "Elegido en una elección especial el 27 de septiembre de 2026; juramentó el 17 de octubre de 2026.",
    source: { label: "CEE, Cataño special election 2026", url: "https://catano2026.ceepur.org/" },
    also: { label: "Metro Puerto Rico", url: "https://www.metro.pr/noticias/2026/10/18/hiram-torres-montalvo-juramenta-como-alcalde-de-catano" },
  },
];

const MONTHS_ES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
/** "Lunes, 14 de diciembre de 2026" → "2026-12-14" */
export function spanishDate(text: string): string | null {
  const m = fold(text).match(/(\d{1,2}) de ([a-z]+) de (\d{4})/);
  const month = m ? MONTHS_ES.indexOf(m[2]) : -1;
  return m && month >= 0 ? `${m[3]}-${String(month + 1).padStart(2, "0")}-${m[1].padStart(2, "0")}` : null;
}

/** The "Calendario Legislativo" on the Senate's home page. */
export function parseSenadoCalendar(html: string): LocalMeeting[] {
  return [...html.matchAll(/<a class="cl_item[^"]*"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].flatMap(m => {
    const title = stripTags(m[2].match(/class="cl_hdr"[^>]*>([\s\S]*?)<\/div>/)?.[1] ?? "");
    const dateText = stripTags(m[2].match(/class="cl_date"[^>]*>([\s\S]*?)<\/div>/)?.[1] ?? "");
    const info = m[2].match(/class="cl_info"[^>]*>([\s\S]*)<\/div>/)?.[1] ?? "";
    const date = spanishDate(dateText);
    if (!title || !date) return [];
    const committee = stripTags(info.match(/<div>([\s\S]*?)<\/div>/)?.[1] ?? "") || null;
    const time = stripTags(info.replace(/<div>[\s\S]*?<\/div>/, "")).match(/\d{1,2}:\d{2}\s*[AP]M/i)?.[0] ?? null;
    return [{ title, date, time, where: committee, url: new URL(decodeHtml(m[1]), SOURCES.senado).toString() }];
  });
}

async function puertoRico(geographies: Geographies, fetchImpl: Fetch, now: Date, t: T = translator()) {
  const municipality = String(layer(geographies, /^Counties$/)?.BASENAME ?? "");
  const senateNumber = Number(layer(geographies, /State Legislative Districts - Upper/)?.BASENAME ?? NaN);
  const houseNumber = Number(layer(geographies, /State Legislative Districts - Lower/)?.BASENAME ?? NaN);
  const sections: LocalSection[] = [];

  // Mayor: CEE's 2024 count, unless the mayor has changed since (PR_MAYOR_CHANGES). No official list of sitting mayors was found.
  // CEE's count also supplies each party's initials and color for the badges.
  const cee = await cached("cee-mayors", 24 * HOUR, async () => parseCeeMayors(await get(SOURCES.ceeMayors, fetchImpl, "latin1"))).catch(() => null);
  const parties = cee?.parties ?? [];
  const change = PR_MAYOR_CHANGES.find(c => fold(c.municipality) === fold(municipality));
  if (change) {
    sections.push({
      id: "pr-mayor", heading: t(`Mayor of ${municipality}`, `Alcaldía de ${municipality}`),
      people: [{ name: change.name, role: t(`Mayor since ${change.since}`, change.roleEs), email: null, phone: null, url: null, party: partyBadge(change.party, parties) }],
      note: t(change.note, change.noteEs), source: change.source, also: change.also, unavailable: false,
    });
  } else {
    const mayor = municipality ? cee?.byMunicipality.get(fold(municipality)) : undefined;
    sections.push({
      id: "pr-mayor", heading: t(`Mayor of ${municipality}`, `Alcaldía de ${municipality}`),
      people: mayor ? [{ name: mayor.name, role: t("Elected in the 2024 general election", "Electo(a) en las elecciones generales de 2024"), email: null, phone: null, url: null, party: partyBadge(mayor.party, parties) }] : [],
      note: t("From the State Elections Commission's (CEE) final count of the 2024 election. Changes since then were last checked Dec. 9, 2026.",
        "Del escrutinio general de la Comisión Estatal de Elecciones (CEE) de 2024. Los cambios desde entonces se revisaron por última vez el 9 de diciembre de 2026."),
      source: { label: t("CEE 2024 results", "Resultados de la CEE 2024"), url: SOURCES.ceeMayorsPage }, unavailable: !mayor,
    });
  }

  // District senators, from each senator's profile on senado.pr.gov.
  const senateDistrict = PR_SENATE_DISTRICTS[senateNumber];
  if (senateDistrict) {
    const heading = t(`Senators, District ${senateDistrict.roman} (${senateDistrict.name})`, `Senadores, Distrito ${senateDistrict.roman} (${senateDistrict.name})`);
    try {
      const senators = await cached("senado", 24 * HOUR, async () => {
        const list = parseSenadoList(await get(SOURCES.senadores, fetchImpl));
        if (list.length === 0) throw new Error("senado.pr.gov: no senators found");
        return inBatches(list, 5, async senator =>
          ({ ...senator, ...senadoProfile(await get(new URL(senator.path, SOURCES.senado).toString(), fetchImpl)) }));
      });
      const mine = senators.filter(s => s.district === senateNumber);
      const atLarge = senators.filter(s => s.district === "at-large").length;
      sections.push({
        id: "pr-senate", heading,
        people: mine.map(s => ({ name: s.name, role: t("Senator", "Senador(a)"), email: s.email, phone: null, url: new URL(s.path, SOURCES.senado).toString(), party: partyBadge(s.party, parties) })),
        note: atLarge ? t(`Puerto Rico also has ${atLarge} at-large senator${atLarge === 1 ? "" : "s"} (por acumulación).`, `Puerto Rico también tiene ${atLarge} ${atLarge === 1 ? "senador(a)" : "senadores"} por acumulación.`) : null,
        source: { label: "Senado de Puerto Rico", url: SOURCES.senadores }, unavailable: mine.length === 0,
      });
    } catch {
      sections.push({ id: "pr-senate", heading, people: [], note: null, source: { label: "Senado de Puerto Rico", url: SOURCES.senadores }, unavailable: true });
    }
  }

  // District representative, and whether the municipality spans several House districts (from the districts' own labels).
  if (Number.isFinite(houseNumber)) {
    const heading = t(`Representative, District ${houseNumber}`, `Representante, Distrito ${houseNumber}`);
    try {
      const reps = await cached("camara", 24 * HOUR, async () => parseCamara(await get(SOURCES.camara, fetchImpl)));
      const mine = reps.filter(r => r.district === houseNumber);
      // The list doesn't show party; each member's own profile does ("Partido: PPD").
      const repParties = await Promise.all(mine.map(r => r.profile
        ? cached(`camara-party:${r.profile}`, 24 * HOUR, async () => camaraParty(await get(r.profile as string, fetchImpl))).catch(() => null)
        : Promise.resolve(null)));
      const atLarge = reps.filter(r => /acumulaci/i.test(r.area)).length;
      const spanning = municipality
        ? [...new Set(reps.filter(r => r.district && new RegExp(`(^|[\\s,–-])${fold(municipality).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[\\s,.])`).test(fold(r.area.replace(/^\d+\s*[–-]\s*/, " "))))
            .map(r => r.district as number))].sort((a, b) => a - b)
        : [];
      const notes = [];
      if (spanning.length > 1) notes.push(t(`${municipality} is split among House districts ${spanning.join(", ")}; if you live near a district line, check yours with the CEE.`, `${municipality} se divide entre los distritos representativos ${spanning.join(", ")}; si vives cerca de una línea entre distritos, confirma el tuyo con la CEE.`));
      if (atLarge) notes.push(t(`Puerto Rico also has ${atLarge} at-large representative${atLarge === 1 ? "" : "s"} (por acumulación).`, `Puerto Rico también tiene ${atLarge} ${atLarge === 1 ? "representante" : "representantes"} por acumulación.`));
      sections.push({
        id: "pr-house", heading: mine[0]?.area ? t(`Representative, District ${mine[0].area}`, `Representante, Distrito ${mine[0].area}`) : heading,
        people: mine.map((r, i) => ({ name: r.name, role: r.role ? t(`Representative (${r.role})`, `Representante (${r.role})`) : t("Representative", "Representante"), email: r.email, phone: r.phone, url: r.profile, party: partyBadge(repParties[i], parties) })),
        note: notes.join(" ") || null,
        source: { label: "Cámara de Representantes", url: SOURCES.camara }, unavailable: mine.length === 0,
      });
    } catch {
      sections.push({ id: "pr-house", heading, people: [], note: null, source: { label: "Cámara de Representantes", url: SOURCES.camara }, unavailable: true });
    }
  }

  const today = todayIn("pr", now);
  const hearings = await cached("senado-calendar", 3 * HOUR, async () => parseSenadoCalendar(await get(`${SOURCES.senado}/`, fetchImpl))).catch(() => null);
  const meetings: LocalMeetings[] = [{
    id: "pr-senate-hearings", heading: t("Upcoming Senate public hearings", "Próximas vistas públicas del Senado"),
    items: hearings ? hearings.filter(h => h.date >= today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5) : null,
    source: { label: "Senado de Puerto Rico, Calendario Legislativo", url: `${SOURCES.senado}/` },
  }];
  return { place: municipality, sections, meetings };
}

// ── Guam ────────────────────────────────────────────────────────────────────

export type GuamOfficial = { name: string; role: string; village: string; email: string | null; phone: string | null; url: string | null };

/** mcog.guam.gov/directory: one <article> per mayor or vice mayor (each appears twice, for mobile and desktop). */
export function parseMcogDirectory(html: string): GuamOfficial[] {
  const people = new Map<string, GuamOfficial>();
  for (const article of html.split("<article").slice(1)) {
    const link = article.match(/<h2 class="post-title">\s*<a href="([^"]+)">([\s\S]*?)<\/a>/);
    const role = stripTags(article.match(/<em>([\s\S]*?)<\/em>/)?.[1] ?? "");
    const village = stripTags(article.match(/class="post-meta">([\s\S]*?)<\/div>/)?.[1] ?? "").replace(/^Municipality of\s+/i, "");
    if (!link || !role || !village) continue;
    const name = stripTags(link[2]).replace(/^Honorable\s+/i, "");
    const key = `${name}|${role}|${village}`;
    if (people.has(key)) continue;
    const phone = stripTags(article.match(/Tel:\s*<\/label>[\s\S]*?<\/span>([\s\S]*?)<\/li>/)?.[1] ?? "") || null;
    people.set(key, {
      name, role, village,
      email: validEmail(article.match(/mailto:([^"]+)"/)?.[1] ?? null),
      phone,
      url: new URL(link[1], "https://mcog.guam.gov").toString(),
    });
  }
  return [...people.values()];
}

const MONTHS_EN = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
/** "December 09, 2026" → "2026-12-09" */
export function englishDate(text: string): string | null {
  const m = fold(text).match(/([a-z]+) (\d{1,2}), (\d{4})/);
  const month = m ? MONTHS_EN.indexOf(m[1]) : -1;
  return m && month >= 0 ? `${m[3]}-${String(month + 1).padStart(2, "0")}-${m[2].padStart(2, "0")}` : null;
}

/** The Mayors' Council of Guam meetings table (OpenGovGuam), one row per meeting. */
export function parseOpenGovMeetings(html: string, listUrl: string): Array<LocalMeeting & { village: string; status: string }> {
  return [...html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].flatMap(row => {
    const cells = [...row[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(c => c[1]);
    if (cells.length < 8) return [];
    const title = stripTags(cells[0]);
    const date = englishDate(stripTags(cells[5]));
    if (!title || !date) return [];
    return [{
      title, date,
      village: stripTags(cells[3]),
      status: stripTags(cells[4]),
      time: stripTags(cells[6]) || null,
      where: stripTags(cells[7].replace(/<a[\s\S]*?<\/a>/g, "")) || null,
      url: listUrl,
    }];
  });
}

/** Public hearings and sessions on the Guam Legislature's home-page calendar (certificate presentations and the like left out). */
export function parseGuamLegislatureEvents(html: string): LocalMeeting[] {
  return html.split('<li class="simcal-event').slice(1).flatMap(chunk => {
    const li = chunk.split("</li>")[0];
    const title = stripTags(li.match(/simcal-event-title"[^>]*>([\s\S]*?)<\/span>/)?.[1] ?? "");
    const start = li.match(/itemprop="startDate" content="([^"]+)"/)?.[1] ?? "";
    if (!title || !/^\d{4}-\d{2}-\d{2}T/.test(start)) return [];
    if (!/hearing|session|oversight|roundtable|briefing/i.test(title) || /certificate|presentation|flag raising/i.test(title)) return [];
    const where = decodeHtml(li.match(/<meta itemprop="name" content="([^"]*)"/)?.[1] ?? "").trim() || null;
    const time = li.match(/simcal-event-start-time"[^>]*>([^<]+)</)?.[1]?.trim() ?? null;
    return [{ title, date: start.slice(0, 10), time, where, url: SOURCES.guamCalendar }];
  });
}

async function guam(geographies: Geographies, fetchImpl: Fetch, now: Date, t: T = translator()) {
  const village = String(layer(geographies, /^County Subdivisions$/)?.BASENAME ?? "");
  const sections: LocalSection[] = [];
  let mcogVillage = village;
  try {
    const officials = await cached("mcog", 24 * HOUR, async () => parseMcogDirectory(await get(SOURCES.mcogDirectory, fetchImpl)));
    // MCOG's names can be longer than the Census Bureau's ("Asan-Maina" for "Asan", "Tamuning-Tumon-Harmon" for "Tamuning").
    const key = fold(village);
    const mine = village ? officials.filter(o => fold(o.village) === key || fold(o.village).startsWith(`${key}-`)) : [];
    if (mine[0]) mcogVillage = mine[0].village;
    mine.sort((a, b) => (a.role === "Mayor" ? 0 : 1) - (b.role === "Mayor" ? 0 : 1));
    sections.push({
      id: "gu-mayor", heading: mine.some(o => /vice/i.test(o.role)) ? t(`${mcogVillage} mayor and vice mayor`, `Alcaldía y vicealcaldía de ${mcogVillage}`) : t(`${mcogVillage} mayor`, `Alcaldía de ${mcogVillage}`),
      people: mine.map(o => ({ name: o.name, role: /^vice mayor$/i.test(o.role) ? t(o.role, "Vicealcalde(sa)") : /^mayor$/i.test(o.role) ? t(o.role, "Alcalde(sa)") : o.role, email: o.email, phone: o.phone, url: o.url })),
      note: null, source: { label: t("Mayors' Council of Guam", "Consejo de Alcaldes de Guam"), url: SOURCES.mcogDirectory }, unavailable: mine.length === 0,
    });
  } catch {
    sections.push({ id: "gu-mayor", heading: t(`${village} mayor`, `Alcaldía de ${village}`), people: [], note: null, source: { label: t("Mayors' Council of Guam", "Consejo de Alcaldes de Guam"), url: SOURCES.mcogDirectory }, unavailable: true });
  }
  sections.push({ id: "gu-legislature", heading: t("Guam Legislature", "Legislatura de Guam"), people: [], note: null, source: { label: t("Senators of the Guam Legislature", "Senadores de la Legislatura de Guam"), url: SOURCES.guamSenators }, unavailable: false });

  const today = todayIn("gu", now);
  const villageUrl = `${SOURCES.mcogMeetings}?district_mcog=${encodeURIComponent(mcogVillage)}`;
  const villageMeetings = mcogVillage
    ? await cached(`mcog-meetings:${mcogVillage}`, 3 * HOUR, async () => parseOpenGovMeetings(await get(villageUrl, fetchImpl), villageUrl)).catch(() => null)
    : null;
  const legislature = await cached("guam-legislature", 3 * HOUR, async () => parseGuamLegislatureEvents(await get(SOURCES.guamLegislature, fetchImpl))).catch(() => null);
  const upcoming = (items: LocalMeeting[] | null) => items ? items.filter(m => m.date >= today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5) : null;
  const meetings: LocalMeetings[] = [
    { id: "gu-village", heading: mcogVillage ? t(`Upcoming ${mcogVillage} meetings`, `Próximas reuniones de ${mcogVillage}`) : t("Upcoming village meetings", "Próximas reuniones de la aldea"), items: upcoming(villageMeetings?.map(({ village: _v, status: _s, ...m }) => m) ?? null), source: { label: t("Mayors' Council of Guam meetings", "Reuniones del Consejo de Alcaldes de Guam"), url: villageUrl } },
    { id: "gu-legislature", heading: t("Upcoming Guam Legislature hearings and sessions", "Próximas vistas y sesiones de la Legislatura de Guam"), items: upcoming(legislature), source: { label: t("Guam Legislature calendar", "Calendario de la Legislatura de Guam"), url: SOURCES.guamCalendar } },
  ];
  return { place: mcogVillage, sections, meetings };
}

// ── US Virgin Islands ───────────────────────────────────────────────────────

/** Cloudflare's email obfuscation: the first byte is the key, XORed with each following byte. */
export function decodeCfEmail(hex: string): string {
  const key = parseInt(hex.slice(0, 2), 16);
  let out = "";
  for (let i = 2; i < hex.length; i += 2) out += String.fromCharCode(parseInt(hex.slice(i, i + 2), 16) ^ key);
  return out;
}

/** The current Legislature's page, from the highest-numbered "/legislature/NNth/" link on legvi.org. */
export function latestLegislature(homeHtml: string): string | null {
  const numbers = [...homeHtml.matchAll(/\/legislature\/(\d+)(st|nd|rd|th)\//g)].map(m => ({ n: Number(m[1]), path: `/legislature/${m[1]}${m[2]}/` }));
  numbers.sort((a, b) => b.n - a.n);
  return numbers[0] ? new URL(numbers[0].path, SOURCES.legvi).toString() : null;
}

export type ViSenator = { name: string; district: string; email: string | null; phone: string | null; url: string };

export function parseLegviProfile(html: string, url: string): ViSenator | null {
  const title = decodeHtml(html.match(/<title>([^<]*)<\/title>/)?.[1] ?? "");
  const name = title.replace(/\s*-\s*Legislature of the.*$/i, "").replace(/^Senator\s+/i, "").replace(/\.?\s+\d+(st|nd|rd|th)\s*$/i, "").trim();
  const district = stripTags(html.match(/<b>District:\s*<\/b>\s*([^<]+)/)?.[1] ?? "");
  if (!name || !district) return null;
  const cf = html.match(/data-cfemail="([0-9a-f]+)"/i)?.[1];
  const plain = html.match(/mailto:([^"?]+)/)?.[1];
  return {
    name, district,
    email: validEmail(cf ? decodeCfEmail(cf) : plain ?? null),
    phone: html.match(/Telephone:\s*(?:<[^>]+>\s*)*([()\d][()\d\s.-]{6,}\d)/)?.[1]?.trim() ?? null,
    url,
  };
}

/** Upcoming events from legvi.org's events feed (its MEC calendar), leaving out senators' office-hours entries. */
export function parseLegviEvents(rss: string): LocalMeeting[] {
  return rss.split("<item>").slice(1).flatMap(item => {
    const title = stripTags(item.match(/<title>([\s\S]*?)<\/title>/)?.[1]?.replace(/<!\[CDATA\[|\]\]>/g, "") ?? "");
    const date = item.match(/<mec:startDate>(\d{4}-\d{2}-\d{2})<\/mec:startDate>/)?.[1];
    if (!title || !date || /constituent meetings and office work/i.test(title)) return [];
    return [{
      title, date,
      time: item.match(/<mec:startHour>([^<]+)<\/mec:startHour>/)?.[1]?.trim() ?? null,
      where: stripTags(item.match(/<mec:location>([\s\S]*?)<\/mec:location>/)?.[1] ?? "") || null,
      url: item.match(/<link>([^<]+)<\/link>/)?.[1]?.trim() ?? null,
    }];
  });
}

async function virginIslands(geographies: Geographies, fetchImpl: Fetch, now: Date, t: T = translator()) {
  const island = String(layer(geographies, /^Counties$/)?.BASENAME ?? "");
  // legvi.org's two districts: "St. Croix" and "St. Thomas - St. John" (Water Island is part of St. Thomas in Census geography).
  const district = /croix/i.test(island) ? "St. Croix" : /thomas|john/i.test(island) ? "St. Thomas - St. John" : "";
  const sections: LocalSection[] = [];
  try {
    const { senators, legislature } = await cached("legvi", 24 * HOUR, async () => {
      const current = latestLegislature(await get(SOURCES.legvi, fetchImpl));
      if (!current) throw new Error("legvi.org: no current Legislature link");
      // Named in the heading, so a reader can tell which Legislature the list is from (a new one is seated in January).
      const legislature = current.match(/\/legislature\/(\d+(?:st|nd|rd|th))\//)?.[1] ?? null;
      const page = await get(current, fetchImpl);
      const links = [...new Set([...page.matchAll(/href="(https:\/\/legvi\.org\/senator\/[^"]+)"/g)].map(m => m[1]))];
      const profiles = await inBatches(links, 5, async link => parseLegviProfile(await get(link, fetchImpl), link));
      const out = profiles.filter((p): p is ViSenator => p !== null);
      if (out.length === 0) throw new Error("legvi.org: no senators found");
      return { senators: out, legislature };
    });
    const mine = senators.filter(s => fold(s.district) === fold(district));
    const atLarge = senators.filter(s => /at large/i.test(s.district));
    sections.push({
      id: "vi-district", heading: t(`Senators, ${district.replace(" - ", "/")} district${legislature ? ` (${legislature} Legislature)` : ""}`, `Senadores, distrito de ${district.replace(" - ", "/")}${legislature ? ` (${legislature.replace(/\D+$/, "")}.ª Legislatura)` : ""}`),
      people: mine.map(s => ({ name: s.name, role: t("Senator", "Senador(a)"), email: s.email, phone: s.phone, url: s.url })),
      note: null, source: { label: t("Legislature of the Virgin Islands", "Legislatura de las Islas Vírgenes"), url: SOURCES.legvi }, unavailable: mine.length === 0,
    });
    sections.push({
      id: "vi-at-large", heading: t("Senator at large", "Senador(a) por acumulación"),
      people: atLarge.map(s => ({ name: s.name, role: t("Senator at large", "Senador(a) por acumulación"), email: s.email, phone: s.phone, url: s.url })),
      note: null, source: { label: t("Legislature of the Virgin Islands", "Legislatura de las Islas Vírgenes"), url: SOURCES.legvi }, unavailable: atLarge.length === 0,
    });
  } catch {
    sections.push({ id: "vi-district", heading: t(`Senators, ${district.replace(" - ", "/")} district`, `Senadores, distrito de ${district.replace(" - ", "/")}`), people: [], note: null, source: { label: t("Legislature of the Virgin Islands", "Legislatura de las Islas Vírgenes"), url: SOURCES.legvi }, unavailable: true });
  }
  const today = todayIn("vi", now);
  const events = await cached("legvi-events", 3 * HOUR, async () => parseLegviEvents(await get(SOURCES.legviEvents, fetchImpl))).catch(() => null);
  const meetings: LocalMeetings[] = [{
    id: "vi-legislature", heading: t("Upcoming Legislature sessions and hearings", "Próximas sesiones y vistas de la Legislatura"),
    items: events ? events.filter(e => e.date >= today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5) : null,
    source: { label: t("Legislature of the Virgin Islands calendars", "Calendarios de la Legislatura de las Islas Vírgenes"), url: SOURCES.legviCalendars },
  }];
  return { place: island, sections, meetings };
}

// ── Northern Mariana Islands ────────────────────────────────────────────────

/** Officers elected at the regular general election take office on the second Monday of January
 * of the following year (CNMI Constitution, Art. VIII, Sec. 4): for the Nov. 3, 2026 election, Jan. 11, 2027. */
export const CNMI_TAKES_OFFICE = "2027-01-11";

type CnmiMayor = { name: string; party: string | null; source: LocalSource };
/** One mayor for each island or group of islands (CNMI Constitution, Art. VI, Sec. 2), keyed by Census county name.
 * "current": as each mayor's office names its mayor (the Commission's 2026 results for the Northern Islands, which mark
 * the incumbent). "elected": the Commonwealth Election Commission's certified Nov. 3, 2026 results. Checked Dec. 26, 2026. */
export const CNMI_MAYORS: Record<string, { office: string; site: string | null; current: CnmiMayor; elected: CnmiMayor }> = {
  "Saipan": {
    office: "Saipan", site: "https://saipanmayor.cnmi.gov/",
    current: { name: 'Ramon "RB" Jose Blas Camacho', party: "Independent", source: { label: "Office of the Mayor of Saipan", url: "https://saipanmayor.cnmi.gov/" } },
    elected: { name: 'Ramon "RB" Jose Blas Camacho', party: "Independent", source: { label: "Commonwealth Election Commission, 2026 results", url: SOURCES.cnmiResults2026 } },
  },
  "Tinian": {
    office: "Tinian and Aguiguan", site: "https://tinianmayor.cnmi.gov/",
    current: { name: "Edwin P. Aldan", party: null, source: { label: "Office of the Mayor of Tinian and Aguiguan", url: "https://tinianmayor.cnmi.gov/" } },
    elected: { name: "Antonio San Nicolas Borja", party: "Republican", source: { label: "Commonwealth Election Commission, 2026 results", url: SOURCES.cnmiResults2026 } },
  },
  "Rota": {
    office: "Rota", site: "https://rotamayor.cnmi.gov/",
    current: { name: "Aubry Manglona Hocog", party: "Republican", source: { label: "Office of the Mayor of Rota", url: "https://rotamayor.cnmi.gov/" } },
    elected: { name: "Aubry Manglona Hocog", party: "Republican", source: { label: "Commonwealth Election Commission, 2026 results", url: SOURCES.cnmiResults2026 } },
  },
  "Northern Islands": {
    office: "the Northern Islands", site: null,
    current: { name: "Valentino Taisacan Jr.", party: "Independent", source: { label: "Commonwealth Election Commission, 2026 results", url: SOURCES.cnmiResults2026 } },
    elected: { name: "Keli Aiken Tenorio", party: "Republican", source: { label: "Commonwealth Election Commission, 2026 results", url: SOURCES.cnmiResults2026 } },
  },
};

/** Letter badges for CNMI parties, from the party name each source prints (the Legislature's site has a few typos: "Idependent"). */
export function cnmiParty(label: string | null | undefined): LocalParty | null {
  const text = (label ?? "").trim();
  if (/^rep/i.test(text)) return { short: "R", name: "Republican", color: null };
  if (/^dem/i.test(text)) return { short: "D", name: "Democrat", color: null };
  if (/^i\w*dep|^ind/i.test(text)) return { short: "I", name: "Independent", color: null };
  return null;
}

export type CnmiMember = { name: string; role: string; party: string | null; district: string; phone: string | null; url: string };
const clean = (html: string) => stripTags(html.replace(/&nbsp;/g, " "));

/** Members as listed on cnmileg.net's members page for one chamber (secID 1 = House, 2 = Senate). */
export function parseCnmilegMembers(html: string): CnmiMember[] {
  return [...html.matchAll(/<h4>([\s\S]*?)<\/h4>\s*<h5>([\s\S]*?)<\/h5>\s*<p class="note">([\s\S]*?)<\/p>\s*<p>([\s\S]*?)<\/p>/g)].flatMap(m => {
    const name = clean(m[1]);
    const [party, ...rest] = clean(m[3]).split(",");
    const district = rest.join(",").replace(/[`'’]+$/, "").trim();
    const detail = m[4].match(/members_dtl\.asp\?([^'"]+)/)?.[1]?.replace(/&amp;/g, "&");
    if (!name || !district || !detail) return [];
    return [{
      name, role: clean(m[2]), party: party?.trim() || null, district,
      // Only a number the site prints in full; it has typos like "(670) 664-664-8830".
      phone: m[4].match(/Phone:\s*(\(670\) \d{3}-\d{4})(?![\d-])/)?.[1] ?? null,
      url: new URL(`members_dtl.asp?${detail}`, SOURCES.cnmileg).toString(),
    }];
  });
}

/** The members page for the Legislature a chamber's page links to, and that Legislature's number ("24th"). */
export function cnmilegCurrent(chamberHtml: string, secId: 1 | 2): { url: string; legislature: string | null } | null {
  const legs = chamberHtml.match(new RegExp(`members\\.asp\\?secID=${secId}&(?:amp;)?legsID=(\\d+)`))?.[1];
  if (!legs) return null;
  const legislature = chamberHtml.match(/(\d+(?:st|nd|rd|th))\s+NMC\s+Legislature/i)?.[1] ?? null;
  return { url: new URL(`members.asp?secID=${secId}&legsID=${legs}`, SOURCES.cnmileg).toString(), legislature };
}

/** Upcoming events listed on cnmileg.net's home page: the calendar ids to read. */
export function parseCnmilegUpcoming(homeHtml: string): string[] {
  const box = homeHtml.match(/<div id="calhome">([\s\S]*?)<\/div>/)?.[1] ?? "";
  return [...new Set([...box.matchAll(/calendar_event\.asp\?calID=(\d+)/g)].map(m => m[1]))];
}

/** One event page: date (M/D/YYYY), title, time and place. */
export function parseCnmilegEvent(html: string, url: string): LocalMeeting | null {
  const date = html.match(/<h4>\s*(\d{1,2})\/(\d{1,2})\/(\d{4})\s*<\/h4>/);
  const title = clean(html.match(/<h5>([\s\S]*?)<\/h5>/)?.[1] ?? "");
  if (!date || !title) return null;
  return {
    title, date: `${date[3]}-${date[1].padStart(2, "0")}-${date[2].padStart(2, "0")}`,
    time: clean(html.match(/<p>\s*Time:\s*([\s\S]*?)<\/p>/)?.[1] ?? "") || null,
    where: clean(html.match(/<p>\s*Location:\s*([\s\S]*?)<\/p>/)?.[1] ?? "").replace(/\.$/, "") || null,
    url,
  };
}

const CNMI_SENATORIAL: Record<string, { label: string; labelEs: string; match: RegExp }> = {
  "Rota": { label: "Rota", labelEs: "Rota", match: /first|rota/i },
  "Tinian": { label: "Tinian and Aguiguan", labelEs: "Tinian y Aguiguan", match: /second|tinian/i },
  "Saipan": { label: "Saipan and the Northern Islands", labelEs: "Saipán y las Islas del Norte", match: /third|saipan/i },
  "Northern Islands": { label: "Saipan and the Northern Islands", labelEs: "Saipán y las Islas del Norte", match: /third|saipan/i },
};
/** Election districts outside Saipan's five, as the Commission's 2026 results name them:
 * "Tinian & Aguiguan - Election District 6", "Rota - Election District 7", "Election District 4 & Northern Islands (4D)". */
const CNMI_DISTRICT_BY_ISLAND: Record<string, number> = { "Tinian": 6, "Rota": 7, "Northern Islands": 4 };

async function northernMarianas(geographies: Geographies, fetchImpl: Fetch, now: Date, t: T = translator()) {
  const island = String(layer(geographies, /^Counties$/)?.BASENAME ?? "");
  // The Census Bureau's county subdivisions in the CNMI are its election districts ("Election District (County Subdivision)" on its maps).
  const fromCensus = Number(layer(geographies, /^County Subdivisions$/)?.BASENAME);
  const district = Number.isInteger(fromCensus) && fromCensus >= 1 && fromCensus <= 7 ? fromCensus : CNMI_DISTRICT_BY_ISLAND[island] ?? null;
  const village = String(layer(geographies, /^Incorporated Places$/)?.BASENAME ?? "");
  const today = todayIn("mp", now);
  const beforeTurnover = today < CNMI_TAKES_OFFICE;
  const sections: LocalSection[] = [];

  const mayor = CNMI_MAYORS[island];
  if (mayor) {
    const people: LocalPerson[] = [];
    const sitting = beforeTurnover ? mayor.current : mayor.elected;
    people.push({ name: sitting.name, role: t("Mayor", "Alcalde(sa)"), email: null, phone: null, url: mayor.site, party: cnmiParty(sitting.party) });
    const changes = beforeTurnover && fold(mayor.current.name) !== fold(mayor.elected.name);
    if (changes) people.push({ name: mayor.elected.name, role: t("Mayor-elect, takes office Jan. 11, 2027", "Alcalde(sa) electo(a); asume el 11 de enero de 2027"), email: null, phone: null, url: null, party: cnmiParty(mayor.elected.party) });
    sections.push({
      id: "mp-mayor", heading: t(`Mayor of ${mayor.office}`, `Alcaldía de ${mayor.office}`), people,
      note: beforeTurnover ? t("Officials elected on Nov. 3, 2026 take office Jan. 11, 2027 (CNMI Constitution, Art. VIII, Sec. 4).", "Los funcionarios elegidos el 3 de noviembre de 2026 asumen el 11 de enero de 2027 (Constitución de las Islas Marianas del Norte, Art. VIII, Sec. 4).") : null,
      source: sitting.source,
      also: changes || !beforeTurnover ? { label: t("Commonwealth Election Commission, 2026 results", "Comisión Electoral del Commonwealth, resultados de 2026"), url: SOURCES.cnmiResults2026 } : null,
      unavailable: false,
    });
  }

  const senatorial = CNMI_SENATORIAL[island];
  try {
    const [senate, house] = await cached("cnmileg", 24 * HOUR, async () => {
      const read = async (chamberUrl: string, secId: 1 | 2) => {
        const current = cnmilegCurrent(await get(chamberUrl, fetchImpl), secId);
        if (!current) throw new Error(`cnmileg.net: no members link on ${chamberUrl}`);
        const members = parseCnmilegMembers(await get(current.url, fetchImpl));
        if (members.length === 0) throw new Error("cnmileg.net: no members found");
        return { ...current, members };
      };
      return Promise.all([read(SOURCES.cnmilegSenate, 2), read(SOURCES.cnmilegHouse, 1)]);
    });
    const legislature = (n: string | null) => n ? t(` (${n} Legislature)`, ` (${n.replace(/\D+$/, "")}.ª Legislatura)`) : "";
    const person = (m: CnmiMember, role: string): LocalPerson => ({ name: m.name, role, email: null, phone: m.phone, url: m.url, party: cnmiParty(m.party) });
    const turnoverNote = beforeTurnover ? t("Members elected on Nov. 3, 2026 take office Jan. 11, 2027.", "Los miembros elegidos el 3 de noviembre de 2026 asumen el 11 de enero de 2027.") : null;
    if (senatorial) {
      const mine = senate.members.filter(m => senatorial.match.test(m.district));
      sections.push({
        id: "mp-senate", heading: t(`Senators, ${senatorial.label}`, `Senadores, ${senatorial.labelEs}`) + legislature(senate.legislature),
        people: mine.map(m => person(m, /senator/i.test(m.role) ? t("Senator", "Senador(a)") : t(`Senator, ${m.role}`, `Senador(a), ${m.role}`))),
        note: turnoverNote, source: { label: t("Northern Marianas Commonwealth Legislature", "Legislatura del Commonwealth de las Islas Marianas del Norte"), url: senate.url },
        also: beforeTurnover ? { label: t("2026 election results", "Resultados de las elecciones de 2026"), url: SOURCES.cnmiResults2026 } : null, unavailable: mine.length === 0,
      });
    }
    if (district) {
      const mine = house.members.filter(m => Number(m.district.match(/Election District (\d+)/i)?.[1]) === district);
      sections.push({
        id: "mp-house", heading: t(`Representatives, Election District ${district}`, `Representantes, Distrito Electoral ${district}`) + legislature(house.legislature),
        people: mine.map(m => person(m, /representative/i.test(m.role) ? t("Representative", "Representante") : t(`Representative, ${m.role}`, `Representante, ${m.role}`))),
        note: turnoverNote, source: { label: t("Northern Marianas Commonwealth Legislature", "Legislatura del Commonwealth de las Islas Marianas del Norte"), url: house.url },
        also: beforeTurnover ? { label: t("2026 election results", "Resultados de las elecciones de 2026"), url: SOURCES.cnmiResults2026 } : null, unavailable: mine.length === 0,
      });
    }
  } catch {
    sections.push({ id: "mp-legislature", heading: t("Northern Marianas Commonwealth Legislature", "Legislatura del Commonwealth de las Islas Marianas del Norte"), people: [], note: null, source: { label: t("Northern Marianas Commonwealth Legislature", "Legislatura del Commonwealth de las Islas Marianas del Norte"), url: SOURCES.cnmileg }, unavailable: true });
  }

  const events = await cached("cnmileg-events", 3 * HOUR, async () => {
    const ids = parseCnmilegUpcoming(await get(SOURCES.cnmileg, fetchImpl)).slice(0, 8);
    const items = await inBatches(ids, 4, async id => {
      const url = new URL(`calendar_event.asp?calID=${id}`, SOURCES.cnmileg).toString();
      return parseCnmilegEvent(await get(url, fetchImpl), url);
    });
    return items.filter((m): m is LocalMeeting => m !== null);
  }).catch(() => null);
  const meetings: LocalMeetings[] = [{
    id: "mp-legislature", heading: t("Upcoming Legislature sessions and hearings", "Próximas sesiones y vistas de la Legislatura"),
    items: events ? events.filter(e => e.date >= today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5) : null,
    source: { label: t("Commonwealth Legislature calendar", "Calendario de la Legislatura del Commonwealth"), url: SOURCES.cnmilegCalendar },
  }];
  return { place: village || island, sections, meetings };
}

// ── American Samoa ──────────────────────────────────────────────────────────

/** Legislators' terms start at noon on Jan. 3 after their election (Revised Constitution of American Samoa, Art. II, Sec. 6). */
export const AS_TAKES_OFFICE = "2027-01-03";

/** House districts by village (A.S.C.A. § 2.0302) for the counties split among several districts. */
const AS_HOUSE_VILLAGES: Record<number, string[]> = {
  5: ["Fagaitua", "Amaua", "Auto", "Avaio", "Alega", "Aumi", "Laulii"],
  6: ["Sailele", "Masausi", "Masefau", "Afono"],
  7: ["Fatumafuti", "Fagaalu", "Utulei"],
  8: ["Fagatogo"],
  9: ["Pago Pago"],
  10: ["Satala", "Atuu", "Leloaloa"],
  11: ["Aua"],
};
/** House district for counties that are one district (A.S.C.A. § 2.0302; Tualauta is the code's Ma'upu county). */
const AS_HOUSE_BY_COUNTY: Record<string, number> = {
  "tau": 1, "fitiuta": 1, "faleasao": 1, "ofu": 2, "olosega": 2, "vaifanua": 3, "saole": 4, "ituau": 12, "fofo": 13,
  "lealataua": 14, "tualauta": 15, "maupu": 15, "tualatai": 16, "leasina": 17,
};
/** Senate districts by county (A.S.C.A. § 2.0202). */
const AS_SENATE_BY_COUNTY: Record<string, number> = {
  "tau": 1, "fitiuta": 1, "faleasao": 1, "ofu": 2, "olosega": 2, "saole": 3, "vaifanua": 4, "sua": 5, "maoputasi": 6,
  "ituau": 7, "tualauta": 8, "maupu": 8, "leasina": 9, "tualatai": 10, "fofo": 11, "lealataua": 12,
};
/** How the Government's Fono page labels each House district's seats. */
const AS_HOUSE_LABEL: Record<number, string[]> = {
  1: ["manua"], 2: ["manua"], 3: ["vaifanua"], 4: ["saole"], 5: ["sua 1"], 6: ["sua 2"], 7: ["maoputasi 1"], 8: ["maoputasi 2"],
  9: ["maoputasi 3"], 10: ["maoputasi 4"], 11: ["maoputasi 5"], 12: ["ituau"], 13: ["fofo"], 14: ["alataua", "lealataua"],
  15: ["tualauta"], 16: ["tualatai"], 17: ["aitulagi", "leasina"],
};
const label = (text: string) => fold(text).replace(/#/g, " ").replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim();

export function asHouseDistrict(county: string, village: string): number | null {
  // Only Sua and Ma'oputasi counties are split by village.
  if (["sua", "maoputasi"].includes(label(county))) {
    const v = label(village);
    const hit = Object.entries(AS_HOUSE_VILLAGES).find(([, villages]) => villages.some(name => label(name) === v));
    return hit ? Number(hit[0]) : null;
  }
  return AS_HOUSE_BY_COUNTY[label(county)] ?? null;
}

export type AsMember = { name: string; role: string | null; seat: string; district: number | null };
/** The Senate and House lists on the American Samoa Government's Fono page, and its office phone numbers. */
export function parseAsFono(html: string): { senate: AsMember[]; house: AsMember[]; phones: { senate: string | null; house: string | null } } {
  const lines = [...html.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map(m => stripTags(m[1]).replace(/[\u200B\uFEFF]/g, "").trim()).filter(Boolean);
  const senateAt = lines.findIndex(l => /^SENATE$/i.test(l));
  const houseAt = lines.findIndex(l => /^HOUSE OF REPRESENTATIVES$/i.test(l));
  const split = (line: string) => {
    const dash = [...line.matchAll(/\s[-–—]\s/g)].pop();
    if (!dash || dash.index === undefined) return null;
    const who = line.slice(0, dash.index).replace(/^Honorable\s+/i, "").trim();
    const [name, role] = who.split(/,\s*/);
    return { name: name.trim(), role: role?.trim() || null, rest: line.slice(dash.index + dash[0].length).trim() };
  };
  // Each list runs until the first line that isn't a member (the page goes on to other links).
  const run = (from: number, read: (line: string) => AsMember | null) => {
    const out: AsMember[] = [];
    for (const line of from < 0 ? [] : lines.slice(from + 1)) {
      const member = read(line);
      if (!member) break;
      out.push(member);
    }
    return out;
  };
  const senate = run(senateAt, line => {
    const parts = split(line);
    const seat = parts?.rest.match(/^District\s*#(\d+):\s*(.+)$/i);
    return parts && seat ? { name: parts.name, role: parts.role, seat: seat[2].trim(), district: Number(seat[1]) } : null;
  });
  const house = run(houseAt, line => {
    const parts = split(line);
    return parts && parts.name && parts.rest ? { name: parts.name, role: parts.role, seat: parts.rest, district: null } : null;
  });
  const text = stripTags(html);
  return {
    senate, house,
    phones: {
      senate: text.match(/Senate:\s*(\(684\)\s*\d{3}-\d{4})/)?.[1] ?? null,
      house: text.match(/House of Representatives:\s*(\(684\)\s*\d{3}-\d{4})/)?.[1] ?? null,
    },
  };
}

async function americanSamoa(geographies: Geographies, fetchImpl: Fetch, now: Date, t: T = translator()) {
  const county = String(layer(geographies, /^County Subdivisions$/)?.BASENAME ?? "");
  const village = String(layer(geographies, /^Incorporated Places$/)?.BASENAME ?? "");
  const before = todayIn("as", now) < AS_TAKES_OFFICE;
  const source = { label: t("American Samoa Government, Legislature (Fono)", "Gobierno de Samoa Estadounidense, Legislatura (Fono)"), url: SOURCES.asFono };
  const sections: LocalSection[] = [];
  const houseDistrict = asHouseDistrict(county, village);
  const senateDistrict = AS_SENATE_BY_COUNTY[label(county)] ?? null;
  try {
    const fono = await cached("as-fono", 24 * HOUR, async () => {
      const parsed = parseAsFono(await get(SOURCES.asFono, fetchImpl));
      if (parsed.senate.length === 0 && parsed.house.length === 0) throw new Error("americansamoa.gov: no Fono members found");
      return parsed;
    });
    if (senateDistrict) {
      const mine = fono.senate.filter(m => m.district === senateDistrict);
      sections.push({
        id: "as-senate", heading: t(`Senators, Senate District ${senateDistrict}`, `Senadores, Distrito Senatorial ${senateDistrict}`),
        people: mine.map(m => ({ name: m.name, role: m.role ? t(`Senator (${m.seat}), Senate ${m.role}`, `Senador(a) (${m.seat}), ${m.role} del Senado`) : t(`Senator (${m.seat})`, `Senador(a) (${m.seat})`), email: null, phone: null, url: null })),
        // How senators are chosen: Congresswoman Radewagen's district page (radewagen.house.gov/about/our-district).
        note: [fono.phones.senate && t(`Senate office: ${fono.phones.senate}.`, `Oficina del Senado: ${fono.phones.senate}.`), t("Senators are chosen by matai (chiefs) following Samoan custom, not by popular vote.", "Los senadores los eligen los matai (jefes) según la costumbre samoana, no por voto popular.")].filter(Boolean).join(" "),
        source, also: null, unavailable: mine.length === 0,
      });
    }
    // An unsplit county, or a village the district law names; otherwise every seat in the reader's county.
    const wanted = houseDistrict ? AS_HOUSE_LABEL[houseDistrict] : [label(county)];
    const mine = fono.house.filter(m => wanted.some(w => houseDistrict ? label(m.seat) === w : label(m.seat).startsWith(w)));
    const swains = /^swains/.test(label(county));
    const where = houseDistrict ? (houseDistrict <= 2 ? "Manu'a" : t(`House District ${houseDistrict}`, `Distrito Representativo ${houseDistrict}`)) : swains ? t("Swains Island", "isla Swains") : t(`${county} county`, `condado de ${county}`);
    const notes = [
      !houseDistrict && county && !swains ? t(`${village || "Your village"} isn't named in the House district law (A.S.C.A. § 2.0302), so all of ${county}'s representatives are listed.`, `La ley de distritos representativos (A.S.C.A. § 2.0302) no nombra ${village ? `a ${village}` : "tu aldea"}, así que se muestran todos los representantes de ${county}.`) : null,
      fono.phones.house ? t(`House office: ${fono.phones.house}.`, `Oficina de la Cámara: ${fono.phones.house}.`) : null,
      before ? t("Representatives elected on Nov. 3, 2026 take office at noon on Jan. 3, 2027 (Revised Constitution, Art. II, Sec. 6).", "Los representantes elegidos el 3 de noviembre de 2026 asumen al mediodía del 3 de enero de 2027 (Constitución Revisada, Art. II, Sec. 6).") : null,
    ].filter(Boolean);
    sections.push({
      id: "as-house", heading: swains ? t("Swains Island delegate", "Delegado(a) de la isla Swains") : t(`Representatives, ${where}`, `Representantes, ${where}`),
      people: mine.map(m => ({ name: m.name, role: m.role ? t(`Representative (${m.seat}), ${m.role}`, `Representante (${m.seat}), ${m.role}`) : t(`Representative (${m.seat})`, `Representante (${m.seat})`), email: null, phone: null, url: null })),
      note: notes.join(" ") || null, source,
      also: before ? { label: t("American Samoa Election Office, 2026 results", "Oficina Electoral de Samoa Estadounidense, resultados de 2026"), url: SOURCES.asResults2026 } : null,
      unavailable: mine.length === 0,
    });
  } catch {
    sections.push({ id: "as-fono", heading: t("American Samoa Legislature (Fono)", "Legislatura de Samoa Estadounidense (Fono)"), people: [], note: null, source, unavailable: true });
  }
  return { place: village || county, sections, meetings: [] as LocalMeetings[] };
}

// ── Entry point ─────────────────────────────────────────────────────────────

export async function myLocalGovernment(
  user: { location?: string | null; zipCode?: string | null; language?: string | null },
  fetchImpl: Fetch = fetch,
  now = new Date(),
): Promise<LocalGovernment> {
  const jurisdiction = locationJurisdiction(user.location);
  if (jurisdiction !== "pr" && jurisdiction !== "gu" && jurisdiction !== "vi" && jurisdiction !== "mp" && jurisdiction !== "as") return { status: "not-territory" };
  const placed = await placeReader(user, fetchImpl);
  if (!placed) return { status: "needs-place", territory: jurisdiction };
  const build = { pr: puertoRico, gu: guam, vi: virginIslands, mp: northernMarianas, as: americanSamoa }[jurisdiction];
  const { place, sections, meetings } = await build(placed.geographies, fetchImpl, now, translator(user.language));
  if (!place) return { status: "needs-place", territory: jurisdiction };
  return { status: "found", territory: jurisdiction, place, basis: placed.basis, sections, meetings };
}

export function registerLocalGovernmentRoute(app: Express) {
  // Uses the reader's saved town and ZIP code; nothing about where they live goes in the URL.
  app.get("/api/local-government/mine", requireAuth, async (req, res) => {
    try {
      res.set("Cache-Control", "private, no-store").json(await myLocalGovernment(req.dbUser ?? {}));
    } catch (error) {
      console.error("Local government lookup error:", error);
      res.status(503).json({ error: "Local government sources are unavailable right now." });
    }
  });
}
