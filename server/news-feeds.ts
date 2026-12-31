import { createHash } from "node:crypto";
import { titleFromText } from "./social-feeds";
import Parser from "rss-parser";
import { z } from "zod";
import { matchArticleInterests } from "./article-personalization";
import type { IStorage } from "./storage";

export interface NewsSource {
  id: string;
  name: string;
  url: string;
  description: string;
  language: string;
  /** Where the newsroom reports from, as written in the Sources sheet ("Guam", "US Federal"…). */
  jurisdiction?: string;
  /** The Sources sheet's type column ("News Organization", "Government"). */
  type?: string;
  /** A feed a reader added themselves; its stories are stored as private to that feed. */
  custom?: boolean;
}

export function sourcesFromRecords(records: string[][]): NewsSource[] {
  const descriptions: Record<string, string> = {
    Pasquines: "Nonprofit news covering all five US territories",
    "Google News - U.S. Civic Info": "Civic news and government updates",
    "Diálogo UPR": "University of Puerto Rico news and academic perspectives",
    "Las Noticias TeleOnce": "Local Puerto Rican television news",
    "Sin Comillas": "Independent journalism and investigative reporting",
    "Noticentro WAPA": "WAPA TV news and current events",
    "Centro de Periodismo Investigativo": "Investigative journalism and in-depth reporting",
  };
  return records.slice(1).map((row, index) => {
    const name = row[1]?.trim() || "";
    return {
      id: row[0]?.trim() || `source-${index + 1}`,
      name,
      url: row[2]?.trim() || "",
      description: descriptions[name] || `News and updates from ${name}`,
      language: row[3]?.trim().toLowerCase() || "es",
      jurisdiction: row[4]?.trim() || undefined,
      ...(row[5]?.trim() ? { type: row[5].trim() } : {}),
    };
  }).filter(source => source.name);
}

const parser = new Parser();
const SAN_JUAN_OLD_FEED = "https://sanjuan.pr/noticias/feed";
const SAN_JUAN_NEWS = "https://sanjuan.pr/noticias/data";
const MAX_ATTEMPTS = 3;
const MAX_WAIT_MS = 10_000;
const REQUEST_TIMEOUT_MS = 10_000;

interface FetchDependencies {
  fetch: typeof fetch;
  sleep: (ms: number) => Promise<void>;
  now: () => number;
}

const defaults: FetchDependencies = {
  fetch: (...args) => fetch(...args),
  sleep: ms => new Promise(resolve => setTimeout(resolve, ms)),
  now: () => Date.now(),
};

function retryAfterMs(header: string | null, now: number): number | undefined {
  if (!header) return undefined;
  const seconds = Number(header);
  if (Number.isFinite(seconds) && seconds >= 0) return seconds * 1000;
  const date = Date.parse(header);
  return Number.isFinite(date) ? Math.max(0, date - now) : undefined;
}

// Redirects are followed by fetch. Never retry permanent errors, malformed XML,
// or a Retry-After that exceeds the wait budget (do not retry earlier than asked).
export async function fetchFeedText(url: string, overrides: Partial<FetchDependencies> = {}): Promise<string> {
  const deps = { ...defaults, ...overrides };
  let waited = 0;
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    let response: Response | undefined;
    let failure: unknown;
    try {
      response = await deps.fetch(url, {
        redirect: "follow",
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        headers: {
          "User-Agent": "Citizai/1.0 (news feed reader)",
          Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml, application/json",
        },
      });
      if (response.ok) return await response.text();
      failure = new Error(`HTTP ${response.status} from ${response.url || url}`);
    } catch (error) {
      failure = error;
    }
    const transient = !response || response.ok || [408, 429, 500, 502, 503, 504].includes(response.status);
    const delay = Math.max(
      1000 * 2 ** attempt,
      retryAfterMs(response?.headers.get("retry-after") ?? null, deps.now()) ?? 0,
    );
    await response?.body?.cancel().catch(() => {});
    if (!transient || attempt === MAX_ATTEMPTS - 1 || waited + delay > MAX_WAIT_MS) {
      throw failure;
    }
    waited += delay;
    await deps.sleep(delay);
  }
  throw new Error("Feed retry limit reached");
}

const sanJuanSchema = z.object({
  data: z.array(z.object({
    id_page_enc: z.string().min(1),
    nb_page: z.string().min(1),
    tx_page: z.string().nullable(),
    fe_registro: z.string().regex(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/),
  })),
});

export async function fetchSourceItems(source: NewsSource, deps: Partial<FetchDependencies> = {}): Promise<Parser.Item[]> {
  // The municipality replaced WordPress with a new portal, with no advertised
  // RSS. Use the public JSON endpoint its official Noticias page uses instead.
  // Only override the exact obsolete URL; future catalog edits remain authoritative.
  if (source.id === "san_juan" && source.url.replace(/\/$/, "") === SAN_JUAN_OLD_FEED) {
    const news = sanJuanSchema.parse(JSON.parse(await fetchFeedText(SAN_JUAN_NEWS, deps)));
    return news.data.map(item => ({
      guid: `san-juan:${item.id_page_enc}`,
      link: `https://sanjuan.pr/noticias/${encodeURIComponent(item.id_page_enc)}`,
      title: item.nb_page,
      contentSnippet: item.tx_page || "",
      // Puerto Rico stays on Atlantic Standard Time throughout the year.
      pubDate: `${item.fe_registro.replace(" ", "T")}-04:00`,
    }));
  }
  const items = (await parser.parseString(repairFeedXml(await fetchFeedText(source.url, deps)))).items;
  return isDcGovernmentFeed(source.url) ? items.filter(isDcGovernmentRelease) : items;
}

/** Some feeds put a bare "&" in a link (…?a=1&b=2), which strict XML parsers reject. Escape only those. */
export function repairFeedXml(xml: string): string {
  return xml.replace(/&(?!(?:[a-zA-Z][a-zA-Z0-9]*|#\d+|#x[0-9a-fA-F]+);)/g, "&amp;");
}

/** A story's identifier as text: some feeds send <guid isPermaLink="false">, which parses to an object. */
export function itemIdentifier(item: { guid?: unknown; link?: string }): string | undefined {
  const guid = item.guid as unknown;
  if (typeof guid === "string" && guid.trim()) return guid.trim();
  if (guid && typeof guid === "object" && typeof (guid as { _?: unknown })._ === "string") return ((guid as { _: string })._).trim() || item.link;
  return item.link;
}

// DC agency sites (ddot.dc.gov and others) put staff biographies and other
// pages in the same feed as their news releases. Keep only the releases.
function isDcGovernmentFeed(url: string) {
  try {
    const host = new URL(url).hostname;
    return host === "dc.gov" || host.endsWith(".dc.gov");
  } catch {
    return false;
  }
}

function isDcGovernmentRelease(item: Parser.Item) {
  try {
    return new URL(item.link || "").pathname.startsWith("/release/");
  } catch {
    return false;
  }
}

const SOURCE_CONCURRENCY = 8;

export async function ingestNewsSources(
  sources: NewsSource[],
  store: Pick<IStorage, "getArticlesByIds" | "createArticle">,
  loadItems: typeof fetchSourceItems = fetchSourceItems,
) {
  let articlesCreated = 0;
  const errors: string[] = [];
  // Fetch several newsrooms at once: one slow or failing feed no longer holds up the rest.
  const queue = sources.filter(source => source.url);
  let next = 0;
  const ingestOne = async (source: NewsSource) => {
    try {
      console.log(`Fetching news from ${source.name}: ${source.url}`);
      const items = (await loadItems(source)).slice(0, 5);
      const candidates = items.flatMap(item => {
        const identifier = itemIdentifier(item);
        if (!identifier) return [];
        return [{
          item,
          id: `${source.id}-${createHash("sha256").update(identifier).digest("hex")}`,
          legacyId: `${source.id}-${Buffer.from(identifier).toString("base64").replace(/[^a-zA-Z0-9]/g, "").substring(0, 50)}`,
        }];
      });
      // Old truncated-base64 IDs collide for links with long common prefixes.
      // Keep old rows (and saved references), skip exact old articles, and use
      // full-identifier hashes for genuinely new stories.
      const existing = await store.getArticlesByIds(candidates.flatMap(item => [item.id, item.legacyId]));
      for (const { item, id, legacyId } of candidates) {
        if (existing.some(article => article.id === id ||
          (article.id === legacyId && article.url === (item.link || source.url)))) continue;
        try {
          const title = item.title?.trim() || titleFromText(item.contentSnippet || item.content) || "Untitled";
          const summary = (item.contentSnippet || item.content || "No summary available").substring(0, 500);
          const date = new Date(item.pubDate || item.isoDate || "");
          await store.createArticle({
            id, title, summary, source: source.name, url: item.link || source.url,
            publishedAt: Number.isNaN(date.getTime()) ? new Date() : date,
            language: source.language, isEvent: false,
            matchedInterests: matchArticleInterests(title, summary),
            ...(source.custom ? { customFeedUrl: source.url } : {}),
          });
          articlesCreated++;
        } catch (error) {
          // A concurrent ingestion may already have inserted this same story.
          const code = (error as { code?: string; cause?: { code?: string } })?.code ||
            (error as { cause?: { code?: string } })?.cause?.code;
          if (code !== "23505") {
            const message = `Failed to store article from ${source.name}: ${error instanceof Error ? error.message : "Unknown error"}`;
            console.error(message);
            errors.push(message);
          }
        }
      }
    } catch (error) {
      const message = `Failed to fetch feed from ${source.name}: ${error instanceof Error ? error.message : "Unknown error"}`;
      console.error(message);
      errors.push(message);
    }
  };
  await Promise.all(Array.from({ length: Math.min(SOURCE_CONCURRENCY, queue.length) }, async () => {
    while (next < queue.length) await ingestOne(queue[next++]);
  }));
  return { articlesCreated, sourcesProcessed: queue.length, errors };
}
