import { z } from "zod";
import { PLACE_CODES, PLACES, type Jurisdiction } from "./places";

// Places and their legislatures come from the place configs (shared/places/).
export const jurisdictions = PLACE_CODES;
export type { Jurisdiction };
export const officialHosts: string[] = PLACES.flatMap(place => place.legislature.officialHosts);
export function officialUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password &&
      officialHosts.some(host => url.hostname === host || url.hostname.endsWith(`.${host}`));
  } catch { return false; }
}
const sourceUrl = z.string().refine(officialUrl, "Official HTTPS source required");
export const billRecordSchema = z.object({
  id: z.string().min(1), jurisdiction: z.enum(jurisdictions),
  billNumber: z.string().min(1), title: z.string().min(1),
  status: z.string().default("Unknown"), sponsor: z.string().nullable().default(null),
  sponsorRegion: z.string().nullable().default(null),
  summary: z.string().default(""), introduced: z.string().nullable().default(null),
  lastAction: z.string().nullable().default(null),
  url: sourceUrl, sourceUrl, fetchedAt: z.string().datetime(),
  sourceUpdatedAt: z.string().nullable().default(null),
});
export type BillRecord = z.infer<typeof billRecordSchema>;
export const chamberSources = {
  us_senate: { name: "U.S. Senate", sourceUrl: "https://www.senate.gov/legislative/floor_activity_pail.htm" },
  us_house: { name: "U.S. House", sourceUrl: "https://clerk.house.gov/FloorSummary" },
  pr_senate: { name: "PR Senate", sourceUrl: "https://senado.pr.gov/" },
  pr_house: { name: "PR House", sourceUrl: "https://www.camara.pr.gov/" },
} as const;
export type ChamberId = keyof typeof chamberSources;
export const sessionRecordSchema = z.object({
  id: z.enum(["us_senate", "us_house", "pr_senate", "pr_house"]),
  status: z.enum(["In Session", "Adjourned", "Unknown"]),
  sourceUrl, fetchedAt: z.string().datetime().nullable(),
  evidenceAt: z.string().datetime().nullable(),
  validUntil: z.string().datetime().nullable(),
  evidence: z.string().default(""),
  // When the chamber last held a floor sitting, from the official record.
  lastSitting: z.string().datetime().nullable().default(null),
});
export type SessionRecord = z.infer<typeof sessionRecordSchema>;
export function publicSession(id: ChamberId, record?: SessionRecord, now = new Date()) {
  const confirmed = record && record.status !== "Unknown" && record.evidenceAt && record.validUntil &&
    Date.parse(record.evidenceAt) <= now.getTime() && Date.parse(record.validUntil) > now.getTime();
  return {
    id, name: chamberSources[id].name, status: confirmed ? record.status : "Unknown",
    sourceUrl: record?.sourceUrl ?? chamberSources[id].sourceUrl,
    lastUpdated: record?.evidenceAt ?? null, fetchedAt: record?.fetchedAt ?? null,
    lastSitting: record?.lastSitting ?? null, tracked: id === "us_house" || id === "us_senate",
    reason: confirmed ? undefined : "Current sitting status cannot be confirmed from fresh official evidence.",
  };
}
export function locationJurisdiction(location: unknown): Jurisdiction | null {
  if (typeof location !== "string") return null;
  const text = location.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  // DC first, as before, so "Washington, DC" never reads as anything else.
  const ordered = [...PLACES].sort((a, b) => Number(b.code === "dc") - Number(a.code === "dc"));
  return ordered.find(place => place.matches?.test(text))?.code ?? null;
}

type SittingInfo = { status: string; lastSitting?: string | null; tracked?: boolean };
/** Short, honest label: live status when fresh, otherwise when the chamber last met. */
export function sittingLabel(info: SittingInfo, lang: "en" | "es" | string = "en", now = new Date()): string {
  const es = lang === "es";
  if (info.status === "In Session") return es ? "En sesión" : "In session";
  if (info.status === "Adjourned") return es ? "En receso" : "Adjourned";
  if (info.tracked === false) return es ? "Aún sin seguimiento" : "Not tracked yet";
  // No official record we can read right now: point people to the source.
  if (!info.lastSitting) return es ? "Ver sitio oficial" : "See official site";
  const zone = "America/New_York";
  const day = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: zone }).format(d);
  const last = new Date(info.lastSitting);
  if (day(last) === day(now)) return es ? "Sesionó hoy" : "Met today";
  const date = new Intl.DateTimeFormat(es ? "es" : "en-US", { timeZone: zone, month: "short", day: "numeric" }).format(last);
  return es ? `Última sesión: ${date}` : `Last met ${date}`;
}
