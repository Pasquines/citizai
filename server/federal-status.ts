import type { Express } from "express";
import { readSessions } from "./legislation/repository";
import { chamberSources } from "../shared/legislation";

// "Federal government" strip in the footer: one current, official fact per branch.
//  - Legislative: when the House and Senate last met (official floor records;
//    the Senate falls back to the Congressional Record via the Congress.gov API).
//  - Executive: the newest presidential document in the Federal Register.
//  - Judicial: the newest order list or opinion date from supremecourt.gov.
// Anything that can't be confirmed is left out rather than guessed.

export type BranchItem = { id: string; label: string; detail: string | null; date: string; url: string };
type Fetcher = typeof fetch;
const HOUR = 60 * 60 * 1000;
const UA = "Citizai/1.0 (+https://github.com/Pasquines/citizai)";

/** Last day each chamber met, from the daily Congressional Record (Congress.gov API). */
export async function sittingsFromCongressionalRecord(fetchImpl: Fetcher = fetch): Promise<{ house: string | null; senate: string | null }> {
  const found = { house: null as string | null, senate: null as string | null };
  const key = process.env.CONGRESS_API_KEY;
  if (!key) return found;
  const headers = { "X-Api-Key": key, Accept: "application/json", "User-Agent": UA };
  const list = await fetchImpl("https://api.congress.gov/v3/daily-congressional-record?format=json&limit=5", { headers, signal: AbortSignal.timeout(15000) });
  if (!list.ok) return found;
  const issues = ((await list.json()) as { dailyCongressionalRecord?: Array<{ issueDate?: string; url?: string }> }).dailyCongressionalRecord ?? [];
  for (const issue of issues) {
    if (found.house && found.senate) break;
    if (!issue.issueDate || !issue.url) continue;
    const detail = await fetchImpl(`${issue.url}${issue.url.includes("?") ? "&" : "?"}format=json`, { headers, signal: AbortSignal.timeout(15000) });
    if (!detail.ok) continue;
    // The issue lists its sections; a chamber's section means it met that day.
    const body = await detail.text();
    const day = issue.issueDate.slice(0, 10);
    if (!found.senate && /"name"\s*:\s*"Senate( Section)?"/i.test(body)) found.senate = day;
    if (!found.house && /"name"\s*:\s*"House( Section)?"/i.test(body)) found.house = day;
  }
  return found;
}

export async function senateFromCongressionalRecord(fetchImpl: Fetcher = fetch): Promise<string | null> {
  return (await sittingsFromCongressionalRecord(fetchImpl)).senate;
}

export async function latestPresidentialDocument(fetchImpl: Fetcher = fetch): Promise<BranchItem | null> {
  const url = "https://www.federalregister.gov/api/v1/documents.json?per_page=1&order=newest&conditions[type][]=PRESDOCU&fields[]=title&fields[]=publication_date&fields[]=html_url&fields[]=subtype&fields[]=signing_date";
  const response = await fetchImpl(url, { headers: { Accept: "application/json", "User-Agent": UA }, signal: AbortSignal.timeout(15000) });
  if (!response.ok) return null;
  const doc = ((await response.json()) as { results?: Array<{ title?: string; publication_date?: string; html_url?: string; subtype?: string; signing_date?: string }> }).results?.[0];
  if (!doc?.title || !doc.html_url?.startsWith("https://www.federalregister.gov/")) return null;
  return { id: "white_house", label: "White House", detail: doc.subtype || "Presidential document",
    date: (doc.signing_date || doc.publication_date || "").slice(0, 10), url: doc.html_url };
}

export function parseCourtDates(html: string): string | null {
  // Order lists and opinions are listed with dates like 11/24/26.
  const dates = [...html.matchAll(/\b(\d{2})\/(\d{2})\/(\d{2})\b/g)]
    .map(m => `20${m[3]}-${m[1]}-${m[2]}`)
    .filter(d => !Number.isNaN(Date.parse(d)) && Date.parse(d) <= Date.now() + 86400000);
  return dates.sort().at(-1) ?? null;
}

export async function latestSupremeCourtAction(fetchImpl: Fetcher = fetch, now = new Date()): Promise<BranchItem | null> {
  // The Court's term starts in October and is named by that year (OT2026 -> "26").
  const term = String((now.getUTCMonth() >= 9 ? now.getUTCFullYear() : now.getUTCFullYear() - 1) % 100).padStart(2, "0");
  const url = `https://www.supremecourt.gov/orders/ordersofthecourt/${term}`;
  const response = await fetchImpl(url, { headers: { "User-Agent": UA, Accept: "text/html" }, signal: AbortSignal.timeout(15000) });
  if (!response.ok) return null;
  const date = parseCourtDates(await response.text());
  return date ? { id: "supreme_court", label: "Supreme Court", detail: "Orders", date, url } : null;
}

let cache: { at: number; value: unknown } | null = null;

export function registerFederalStatusRoutes(app: Express, fetchImpl: Fetcher = fetch) {
  app.get("/api/federal-status", async (_req, res) => {
    if (cache && Date.now() - cache.at < HOUR) return res.json(cache.value);
    const safe = async <T>(work: () => Promise<T>) => { try { return await work(); } catch { return null; } };
    const [sessions, record, executive, judicial] = await Promise.all([
      safe(() => readSessions()), safe(() => sittingsFromCongressionalRecord(fetchImpl)),
      safe(() => latestPresidentialDocument(fetchImpl)), safe(() => latestSupremeCourtAction(fetchImpl)),
    ]);
    const legislative: BranchItem[] = [];
    for (const id of ["us_house", "us_senate"] as const) {
      const session = sessions?.find(item => item.id === id);
      const fromRecord = id === "us_senate" ? record?.senate : record?.house;
      // Use whichever official record is more recent.
      const dates = [session?.lastSitting?.slice(0, 10), fromRecord].filter((d): d is string => !!d).sort();
      const date = dates.at(-1) ?? null;
      if (date) legislative.push({ id, label: chamberSources[id].name, detail: session?.status === "In Session" ? "In session" : null,
        date, url: chamberSources[id].sourceUrl });
    }
    const value = { legislative, executive, judicial };
    cache = { at: Date.now(), value };
    return res.json(value);
  });
}
