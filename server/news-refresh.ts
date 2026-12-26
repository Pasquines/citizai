import { parse } from "csv-parse/sync";
import type { IStorage } from "./storage";
import { ingestNewsSources, sourcesFromRecords, type NewsSource } from "./news-feeds";
import { customNewsSources } from "./custom-sources";

// One news refresh, shared by the app (POST /api/fetch-articles) and the scheduled
// GitHub Actions job (scripts/ingest-news.ts), so stories arrive even when no one has the app open.

/** The "Citizai Sources" Google Sheet, published as CSV. */
export const SOURCES_CSV_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vSYK6LLFrOdJlcpHW3nvFc7tVGgVxcDIcEUqderQj8abiyCBUWsvczlHA7ilhCyc_W8wJDNxjhUMxrH/pub?gid=0&single=true&output=csv";

export async function loadSourcesCatalog(fetchImpl: typeof fetch = fetch): Promise<NewsSource[]> {
  const response = await fetchImpl(SOURCES_CSV_URL, { signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error(`Failed to fetch sources: ${response.status}`);
  const records = parse(await response.text(), { columns: false, skip_empty_lines: true, trim: true, quote: '"', escape: '"' });
  if (records.length === 0) throw new Error("No data found in Google Sheets CSV");
  return sourcesFromRecords(records);
}

type RefreshStore = Pick<IStorage, "getAllUsers" | "getArticlesByIds" | "createArticle" | "getUnreadNotificationCount" | "createNotification">;

export async function refreshNews(
  store: RefreshStore,
  sources: NewsSource[],
  // Readers' own feeds ride along in the app; their stories stay private to those readers.
  // The scheduled job leaves them out: its logs are public, and those feeds are private.
  { includeReaderSources = true, ingest = ingestNewsSources }: { includeReaderSources?: boolean; ingest?: typeof ingestNewsSources } = {},
) {
  let readerSources: NewsSource[] = [];
  if (includeReaderSources) {
    try { readerSources = customNewsSources((await store.getAllUsers()).map(user => user.customSources)); } catch { /* optional */ }
  }
  const result = await ingest([...sources, ...readerSources], store);
  if (result.articlesCreated > 0) {
    try {
      for (const user of await store.getAllUsers()) {
        if (!user.interests?.length || !user.onboardingComplete) continue;
        if (await store.getUnreadNotificationCount(user.id) >= 20) continue;
        await store.createNotification({
          userId: user.id,
          title: "New Articles Available",
          message: `${result.articlesCreated} new article${result.articlesCreated > 1 ? "s" : ""} matching your interests just arrived.`,
          type: "new_content",
        });
      }
    } catch (error) {
      console.error("Error creating notifications:", error);
    }
  }
  return result;
}
