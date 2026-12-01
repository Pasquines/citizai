// Standalone scheduled ingestion. NEVER import this entry point from the app.
import { scrapePR, scrapeGuam, scrapeCNMI, probeFono } from "./legislation/territories";
import { importSessions } from "./legislation/sessions";
import { openStatesImporter } from "./legislation/openstates";
import { saveBills, saveSession, recordImport, readSessions } from "../server/legislation/repository";

const jobs = [
  ["pr", scrapePR, "Partial SUTRA index: first and last bill-list pages for PC and PS; metadata only. Status and sitting indicators are not inferred from progress graphics."],
  ["gu", scrapeGuam, "Official current Guam bill-list pages (up to six pages); titles, sponsors and introduction dates. Detailed status PDFs are linked, not interpreted."],
  ["mp", scrapeCNMI, "Up to 100 current House and 100 current Senate bills with official detail-page actions and update dates."],
  ["vi", openStatesImporter("vi"), "Legislature of the Virgin Islands via Open States: the 100 most recently updated bills from the official bill tracker; each links to billtracking.legvi.org."],
  ["as", probeFono, ""],
  ["md", openStatesImporter("md"), "Maryland General Assembly via Open States: the 100 most recently updated bills, each linked to its official mgaleg.maryland.gov page."],
  ["va", openStatesImporter("va"), "Virginia General Assembly via Open States: the 100 most recently updated bills, each linked to its official Virginia LIS page."],
] as const;
let failed = false;
const only = process.argv[2];
for (const [id, run, coverage] of jobs) {
  if (only && only !== id) continue;
  try {
    const records = await run();
    if (!records.length) throw new Error("No verified records retrieved.");
    await saveBills(records);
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
