// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { fetchFeedText, fetchSourceItems, ingestNewsSources, itemIdentifier, repairFeedXml, sourcesFromRecords, type NewsSource } from "./news-feeds";
import type { IStorage } from "./storage";
import type { Article } from "@shared/schema";

const source: NewsSource = {
  id: "wapa_noticentro", name: "Noticentro WAPA", url: "https://wapa.tv/feed",
  language: "es", description: "News",
};
const xml = `<?xml version="1.0"?><rss version="2.0"><channel><title>News</title>
<item><title>Road repair</title><link>https://wapa.tv/noticias/road-repair</link><guid>story-1</guid></item>
</channel></rss>`;

describe("feed fetching", () => {
  it("preserves catalog IDs, names, URLs, descriptions and languages", () => {
    expect(sourcesFromRecords([["key", "name", "url", "lang"], ["san_juan", "Municipio de San Juan", "https://sanjuan.pr/noticias/feed/", "ES"]]))
      .toEqual([{ id: "san_juan", name: "Municipio de San Juan", url: "https://sanjuan.pr/noticias/feed/",
        language: "es", description: "News and updates from Municipio de San Juan" }]);
    expect(sourcesFromRecords([[], ["", "Other", "https://example.com"]])[0].language).toBe("es");
  });

  it("honors Retry-After and recovers a transient 429", async () => {
    const fetcher = vi.fn()
      .mockResolvedValueOnce(new Response("limited", { status: 429, headers: { "retry-after": "2" } }))
      .mockResolvedValueOnce(new Response(xml));
    const sleep = vi.fn().mockResolvedValue(undefined);
    expect(await fetchSourceItems(source, { fetch: fetcher, sleep })).toHaveLength(1);
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(sleep).toHaveBeenCalledWith(2000);
    expect(fetcher.mock.calls[0][1]).toMatchObject({ redirect: "follow" });
    expect(fetcher.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal);
  });

  it("honors HTTP-date Retry-After", async () => {
    const now = Date.parse("2026-10-05T12:00:00Z");
    const fetcher = vi.fn()
      .mockResolvedValueOnce(new Response("", { status: 503, headers: { "retry-after": "Mon, 05 Oct 2026 12:00:03 GMT" } }))
      .mockResolvedValueOnce(new Response(xml));
    const sleep = vi.fn().mockResolvedValue(undefined);
    await fetchFeedText(source.url, { fetch: fetcher, sleep, now: () => now });
    expect(sleep).toHaveBeenCalledWith(3000);
  });

  it("stops after three attempts and exponential backoff", async () => {
    const fetcher = vi.fn().mockImplementation(async () => new Response("limited", { status: 429 }));
    const sleep = vi.fn().mockResolvedValue(undefined);
    await expect(fetchFeedText(source.url, { fetch: fetcher, sleep })).rejects.toThrow("HTTP 429");
    expect(fetcher).toHaveBeenCalledTimes(3);
    expect(sleep.mock.calls.map(call => call[0])).toEqual([1000, 2000]);
  });

  it("does not shorten a long publisher Retry-After or exceed the wait budget", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response("", { status: 429, headers: { "retry-after": "120" } }));
    const sleep = vi.fn();
    await expect(fetchFeedText(source.url, { fetch: fetcher, sleep })).rejects.toThrow("HTTP 429");
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(sleep).not.toHaveBeenCalled();
  });

  it("does not retry permanent HTTP failures or invalid XML", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response("", { status: 404 }));
    await expect(fetchFeedText(source.url, { fetch: fetcher })).rejects.toThrow("HTTP 404");
    expect(fetcher).toHaveBeenCalledTimes(1);
    fetcher.mockReset().mockResolvedValue(new Response("<html>not a feed</html>"));
    await expect(fetchSourceItems(source, { fetch: fetcher })).rejects.toThrow();
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("retries network timeouts without an unbounded loop", async () => {
    const fetcher = vi.fn().mockRejectedValue(new Error("timeout"));
    const sleep = vi.fn().mockResolvedValue(undefined);
    await expect(fetchFeedText(source.url, { fetch: fetcher, sleep })).rejects.toThrow("timeout");
    expect(fetcher).toHaveBeenCalledTimes(3);
  });

  it("retries a timeout while reading a successful HTTP response body", async () => {
    const response = new Response(xml);
    vi.spyOn(response, "text").mockRejectedValue(new Error("body timeout"));
    const fetcher = vi.fn().mockResolvedValueOnce(response).mockResolvedValueOnce(new Response(xml));
    const sleep = vi.fn().mockResolvedValue(undefined);
    expect(await fetchFeedText(source.url, { fetch: fetcher, sleep })).toBe(xml);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("maps San Juan's official public news response to ingestible stories", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      data: [{ id_page_enc: "abc/123", nb_page: "Reparación de alumbrado", tx_page: "40 comunidades",
        fe_registro: "2026-09-17 09:51:06" }],
    })));
    const sanJuan = { ...source, id: "san_juan", url: "https://sanjuan.pr/noticias/feed/" };
    const items = await fetchSourceItems(sanJuan, { fetch: fetcher });
    expect(fetcher.mock.calls[0][0]).toBe("https://sanjuan.pr/noticias/data");
    expect(items[0]).toMatchObject({ guid: "san-juan:abc/123", link: "https://sanjuan.pr/noticias/abc%2F123",
      title: "Reparación de alumbrado", contentSnippet: "40 comunidades", pubDate: "2026-09-17T09:51:06-04:00" });
    expect(sanJuan.url).toBe("https://sanjuan.pr/noticias/feed/");
  });

  it("fails explicitly if the municipal response changes", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response('{"items":[]}'));
    await expect(fetchSourceItems({ ...source, id: "san_juan", url: "https://sanjuan.pr/noticias/feed/" },
      { fetch: fetcher })).rejects.toThrow();
  });

  it("keeps only news releases from DC government feeds", async () => {
    const dcXml = `<?xml version="1.0"?><rss version="2.0"><channel><title>ddot</title>
<item><title>Traffic Advisories</title><link>https://ddot.dc.gov/release/traffic-advisories</link></item>
<item><title>Staff member</title><link>https://ddot.dc.gov/biography/staff-member</link></item>
<item><title>A page</title><link>https://ddot.dc.gov/page/a-page</link></item>
</channel></rss>`;
    const fetcher = vi.fn().mockImplementation(async () => new Response(dcXml));
    const ddot = { ...source, id: "ddot", url: "https://ddot.dc.gov/rss.xml" };
    expect((await fetchSourceItems(ddot, { fetch: fetcher })).map(item => item.title)).toEqual(["Traffic Advisories"]);
    const council = { ...source, id: "dc_council", url: "https://dccouncil.gov/feed/" };
    expect(await fetchSourceItems(council, { fetch: fetcher })).toHaveLength(3);
  });

  it("repairs bare ampersands so a feed with a sloppy link still parses", async () => {
    expect(repairFeedXml("<link>https://x.org/?a=1&b=2</link> &amp; &#8217; &#x27; &nbsp;")).toBe("<link>https://x.org/?a=1&amp;b=2</link> &amp; &#8217; &#x27; &nbsp;");
    const sloppy = `<?xml version="1.0"?><rss version="2.0"><channel><title>N</title><item><title>A &amp; B</title><link>https://x.org/s?id=1&ref=rss</link><guid>s1</guid></item></channel></rss>`;
    const fetcher = vi.fn().mockResolvedValue(new Response(sloppy));
    const items = await fetchSourceItems({ ...source, url: "https://x.org/feed" }, { fetch: fetcher });
    expect(items[0]).toMatchObject({ title: "A & B", link: "https://x.org/s?id=1&ref=rss" });
  });

  it("reads a story's id from <guid> attributes, text or its link", () => {
    expect(itemIdentifier({ guid: { _: "abc", $: { isPermaLink: "false" } } as unknown as string, link: "l" })).toBe("abc");
    expect(itemIdentifier({ guid: " g " })).toBe("g");
    expect(itemIdentifier({ link: "https://x.org/1" })).toBe("https://x.org/1");
    // Prince George's County wraps a <time> element in its <guid>.
    expect(itemIdentifier({ guid: { time: [{ _: "Fri" }], $: { isPermaLink: "false" } } as unknown as string, link: "https://pg.example/node/1" })).toBe("https://pg.example/node/1");
  });

  it("respects a future catalog replacement rather than applying the old override", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(xml));
    await fetchSourceItems({ ...source, id: "san_juan", url: "https://sanjuan.pr/new/feed" }, { fetch: fetcher });
    expect(fetcher.mock.calls[0][0]).toBe("https://sanjuan.pr/new/feed");
  });
});

function memoryStore(initial: Article[] = []) {
  const rows = new Map(initial.map(article => [article.id, article]));
  const store: Pick<IStorage, "getArticlesByIds" | "createArticle"> = {
    async getArticlesByIds(ids) {
      return [...rows.values()].filter(article => ids.includes(article.id));
    },
    async createArticle(article) {
      if (rows.has(article.id)) throw Object.assign(new Error("duplicate"), { code: "23505" });
      const row = article as Article;
      rows.set(article.id, row);
      return row;
    },
  };
  return { rows, store };
}

describe("article ingestion", () => {
  it("retains old articles when a source fails and continues with other sources", async () => {
    const previous = { id: "old-story", source: source.name, url: "https://wapa.tv/old" } as Article;
    const { store, rows } = memoryStore([previous]);
    const healthy = { ...source, id: "healthy", name: "Other News" };
    const load = vi.fn().mockRejectedValueOnce(new Error("HTTP 429")).mockResolvedValueOnce([
      { guid: "new", title: "New article", link: "https://example.com/story", pubDate: "invalid" },
    ]);
    const result = await ingestNewsSources([source, healthy], store, load);
    expect(result).toMatchObject({ articlesCreated: 1, sourcesProcessed: 2 });
    expect(result.errors[0]).toContain("Noticentro WAPA");
    expect(rows.get("old-story")).toBe(previous);
    expect([...rows.values()][1]).toMatchObject({ source: "Other News", language: "es" });
    expect([...rows.values()][1].publishedAt.getTime()).not.toBeNaN();
  });

  it("ingests distinct long-prefix links without ID collisions and remains idempotent", async () => {
    const links = [1, 2, 3, 4, 5, 6].map(i => `https://wapa.tv/noticias/very-long-shared-prefix/article-${i}`);
    const legacyId = `${source.id}-${Buffer.from(links[0]).toString("base64").replace(/[^a-zA-Z0-9]/g, "").substring(0, 50)}`;
    const old = { id: legacyId, url: links[0], source: source.name } as Article;
    const { store, rows } = memoryStore([old]);
    const load = vi.fn().mockResolvedValue(links.map(link => ({ link, title: "News" })));
    expect((await ingestNewsSources([source], store, load)).articlesCreated).toBe(4);
    expect(rows.size).toBe(5);
    expect(rows.get(legacyId)).toBe(old);
    expect((await ingestNewsSources([source], store, load)).articlesCreated).toBe(0);
    expect(rows.size).toBe(5);
  });

  it("reports storage failures and continues storing later articles", async () => {
    const { store, rows } = memoryStore();
    const create = vi.spyOn(store, "createArticle").mockRejectedValueOnce(new Error("database unavailable"));
    const load = vi.fn().mockResolvedValue([{ guid: "one" }, { guid: "two" }]);
    const result = await ingestNewsSources([source], store, load);
    expect(result.articlesCreated).toBe(1);
    expect(result.errors[0]).toContain("database unavailable");
    expect(create).toHaveBeenCalledTimes(2);
    expect(rows.size).toBe(1);
  });
});

describe("ingestion speed", () => {
  it("fetches several newsrooms at once", async () => {
    let inFlight = 0, peak = 0;
    const sources = Array.from({ length: 12 }, (_, i) => ({ id: `s${i}`, name: `S${i}`, url: `https://example.com/${i}`, language: "en" })) as NewsSource[];
    const load = vi.fn(async () => {
      inFlight++; peak = Math.max(peak, inFlight);
      await new Promise(resolve => setTimeout(resolve, 20));
      inFlight--;
      return [];
    });
    const store = { getArticlesByIds: vi.fn(async () => []), createArticle: vi.fn() } as unknown as Pick<IStorage, "getArticlesByIds" | "createArticle">;
    const result = await ingestNewsSources(sources, store, load);
    expect(result.sourcesProcessed).toBe(12);
    expect(load).toHaveBeenCalledTimes(12);
    expect(peak).toBeGreaterThan(1);
    expect(peak).toBeLessThanOrEqual(8);
  });
});
