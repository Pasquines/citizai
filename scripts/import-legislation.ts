// Standalone scheduled ingestion. NEVER import this entry point from the app.
import { scrapePR, scrapeGuam, scrapeCNMI, probeFono } from "./legislation/territories";
import { importSessions } from "./legislation/sessions";
import { openStatesImporter } from "./legislation/openstates";
import { saveBills, saveSession, recordImport, readSessions, removeBillsNotMatching } from "../server/legislation/repository";
import { PLACES, type LegislatureImporter } from "../shared/places";
import type { BillRecord, Jurisdiction } from "../shared/legislation";

// Puerto Rico: Open States first (status and latest action); the SUTRA index only if Open States has nothing.
const PR_OPEN_STATES = "Puerto Rico Legislative Assembly via Open States: the 100 most recently updated bills, each linked to its official page.";
const PR_SUTRA = "Bill titles from the Puerto Rico Legislative Assembly's SUTRA index, each linked to its official page. SUTRA's list doesn't give a bill's status.";
let prCoverage = PR_SUTRA;
async function importPR() {
  try {
    const records = await openStatesImporter("pr")();
    if (records.length) {
      prCoverage = PR_OPEN_STATES;
      return records;
    }
  } catch (error) {
    console.warn(`pr: Open States unavailable (${error instanceof Error ? error.message : "unknown error"}); using SUTRA`);
  }
  prCoverage = PR_SUTRA;
  return scrapePR();
}

// Each place's config (shared/places/) names its importer and what it covers. Congress and the DC Council are
// read by the app on request instead (server/legislation/).
const IMPORTERS: Partial<Record<LegislatureImporter, (code: Jurisdiction) => () => Promise<BillRecord[]>>> = {
  "puerto-rico": () => importPR,
  guam: () => scrapeGuam,
  cnmi: () => scrapeCNMI,
  fono: () => probeFono,
  "open-states": code => openStatesImporter(code),
};
const jobs = PLACES.flatMap(place => {
  const make = IMPORTERS[place.legislature.importer];
  if (!make) return [];
  const coverage = place.code === "pr" ? () => prCoverage : ("coverage" in place.legislature ? place.legislature.coverage : "");
  return [[place.code, make(place.code), coverage] as const];
});
let failed = false;
const only = process.argv[2];
for (const [id, run, coverageOf] of jobs) {
  if (only && only !== id) continue;
  try {
    const records = await run();
    if (!records.length) throw new Error("No verified records retrieved.");
    await saveBills(records);
    const coverage = typeof coverageOf === "function" ? coverageOf() : coverageOf;
    // Once Open States serves Puerto Rico, the older SUTRA rows (ids "pr:<n>") would duplicate its bills.
    if (id === "pr" && coverage === PR_OPEN_STATES) await removeBillsNotMatching("pr", "pr:%:%");
    await recordImport(id, null, coverage);
    console.log(`${id}: stored ${records.length} verified official records`);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Official source import failed";
    await recordImport(id, message);
    // Never delete old data or replace a failure with successful empty/AI data.
    console.error(`${id}: unavailable — ${message}`);
    failed = true;
  }
}
if (!only || only === "sessions") {
  const previous = await readSessions().catch(() => []);
  for (const record of await importSessions()) {
    // A day without a sitting keeps the last known sitting date.
    if (!record.lastSitting) record.lastSitting = previous.find(item => item.id === record.id)?.lastSitting ?? null;
    await saveSession(record);
    console.log(`${record.id}: ${record.status}; evidence ${record.evidenceAt ?? "unavailable"}; last sitting ${record.lastSitting ?? "unknown"}`);
  }
}
// Known unsupported jurisdictions are recorded as failures, not successes.
// Other sources still complete; Actions shows a warning instead of hiding it.
if (failed) console.warn("::warning::Some jurisdictions remain unavailable. See legislative_imports error fields and source coverage documentation.");
process.exit(0);
