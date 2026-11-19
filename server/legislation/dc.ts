import { cleanArticleText } from "../../shared/feed-quality";
import { billRecordSchema } from "../../shared/legislation";
import { importState, recordImport, saveBills } from "./repository";

export function dcBill(raw: any, fetchedAt = new Date().toISOString()) {
  const sourceUrl = `https://lims.dccouncil.gov/Legislation/${encodeURIComponent(raw.legislationNumber)}`;
  return billRecordSchema.parse({
    id: `dc:${raw.legislationNumber}`, jurisdiction: "dc", billNumber: raw.legislationNumber,
    title: raw.shortTitle || raw.title, status: raw.legislationStatus || raw.status || "Unknown",
    sponsor: raw.introducers || raw.introducer || null, summary: cleanArticleText(raw.shortDescription || ""),
    introduced: raw.introductionDate || null, lastAction: null,
    sourceUrl, url: sourceUrl, fetchedAt, sourceUpdatedAt: raw.modified || null,
  });
}
const flights = new Map<string, Promise<void>>();
async function importDC(query: string) {
  if (!process.env.DC_LIMS_API_KEY?.trim()) throw new Error("DC LIMS requires a registered developer token.");
  const id = `dc:${query.trim().toLowerCase()}`;
  const state = await importState(id);
  if (state?.last_success_at && !state.error && Date.now() - new Date(state.last_success_at as string).getTime() < 6 * 3600000) return;
  try {
    // API authentication documented by LIMS; no website scraping in the app.
    const response = await fetch(`https://lims.dccouncil.gov/api/v2/PublicData/${query ? "SearchLegislation" : "LatestLaws/100"}`, {
      method: query ? "POST" : "GET", headers: { Authorization: `Bearer ${process.env.DC_LIMS_API_KEY}`, "Content-Type": "application/json" },
      body: query ? JSON.stringify({ keyword: query, rowLimit: 100, offSet: 0 }) : undefined,
      signal: AbortSignal.timeout(15000), redirect: "error",
    });
    if (!response.ok) throw new Error(`DC LIMS returned HTTP ${response.status}`);
    const data = await response.json();
    if (!Array.isArray(data)) throw new Error("DC LIMS returned an unsupported search response.");
    const fetchedAt = new Date().toISOString();
    const records = data.map(raw => dcBill(raw, fetchedAt));
    await saveBills(records);
    await recordImport(id, null, "Up to 100 official DC LIMS matches per search; previously imported records remain searchable.");
    await recordImport("dc", null, "Partial index: up to 100 official DC LIMS matches per requested search, plus previously imported records.");
  } catch (error) {
    await recordImport(id, error instanceof Error ? error.message : "DC LIMS import failed");
    throw error;
  }
}
export async function refreshDC(query: string) {
  const key = query.trim().toLowerCase();
  if (!flights.has(key)) flights.set(key, importDC(query).finally(() => flights.delete(key)));
  return flights.get(key);
}
