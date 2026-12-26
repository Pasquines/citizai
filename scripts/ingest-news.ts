// Standalone scheduled news refresh (GitHub Actions: .github/workflows/news-import.yml).
// NEVER import this entry point from the app.
import { storage } from "../server/storage";
import { loadSourcesCatalog, refreshNews } from "../server/news-refresh";

async function main() {
  const sources = await loadSourcesCatalog();
  // Public sources only: readers' private feeds stay out of this job's public logs.
  const { articlesCreated, sourcesProcessed, errors } = await refreshNews(storage, sources, { includeReaderSources: false });
  console.log(`News refresh: ${articlesCreated} new stories from ${sourcesProcessed} sources; ${errors.length} source errors.`);
  for (const error of errors) console.warn(`  ${error}`);
}

main().then(() => process.exit(0)).catch(error => {
  console.error("News refresh failed:", error instanceof Error ? error.message : error);
  process.exit(1);
});
