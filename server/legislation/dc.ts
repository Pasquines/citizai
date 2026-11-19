import { cleanArticleText } from "../../shared/feed-quality";
import { billRecordSchema } from "../../shared/legislation";
import { importState, recordImport, saveBills } from "./repository";

export async function refreshDC(query: string) {
  if (!process.env.DC_LIMS_API_KEY) throw new Error("DC LIMS requires a registered developer token.");
  const id = `dc:${query.trim().toLowerCase()}`;
  const state = await importState(id);
  if (state?.last_success_at && !state.error && Date.now() - new Date(state.last_success_at as string).getTime() < 6 * 3600000) return;
  try {
    // API authentication documented by LIMS; no website scraping in the app.
    const response = await fetch("https://lims.dccouncil.gov/api/v2/PublicData/SearchLegislation", {
      method: "POST", headers: { Authorization: `Bearer ${process.env.DC_LIMS_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ keyword: query, rowLimit: 100, offSet: 0 }), signal: AbortSignal.timeout(15000), redirect: "error",
    });
    if (!response.ok) throw new Error(`DC LIMS returned HTTP ${response.status}`);
    const data = await response.json();
    if (!Array.isArray(data)) throw new Error("DC LIMS returned an unsupported search response.");
    const fetchedAt = new Date().toISOString();
    const records = data.map(raw => billRecordSchema.parse({
      id: `dc:${raw.legislationNumber}`, jurisdiction: "dc", billNumber: raw.legislationNumber,
      title: raw.shortTitle || raw.title, status: raw.legislationStatus || raw.status || "Unknown",
      sponsor: raw.introducers || raw.introducer || null, summary: cleanArticleText(raw.shortDescription || ""),
      introduced: raw.introductionDate || null, lastAction: null,
      sourceUrl: `https://lims.dccouncil.gov/Legislation/${encodeURIComponent(raw.legislationNumber)}`,
      url: `https://lims.dccouncil.gov/Legislation/${encodeURIComponent(raw.legislationNumber)}`,
      fetchedAt, sourceUpdatedAt: raw.modified || null,
    }));
    await saveBills(records);
    await recordImport(id, null, "DC Council official LIMS search results.");
    await recordImport("dc", null, "DC Council official LIMS records imported on demand.");
  } catch (error) {
    await recordImport(id, error instanceof Error ? error.message : "DC LIMS import failed");
    throw error;
  }
}
