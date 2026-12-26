// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { loadSourcesCatalog, refreshNews, SOURCES_CSV_URL } from "./news-refresh";
import type { NewsSource } from "./news-feeds";

const sources: NewsSource[] = [{ id: "wamu", name: "WAMU", url: "https://wamu.org/feed/", language: "en", description: "" }];
const users = [
  { id: "u1", interests: ["Housing"], onboardingComplete: true, customSources: [{ name: "My feed", url: "https://private.example/feed" }] },
  { id: "u2", interests: [], onboardingComplete: true, customSources: [] },
];
function store(unread = 0) {
  return {
    getAllUsers: vi.fn(async () => users as any),
    getArticlesByIds: vi.fn(async () => []),
    createArticle: vi.fn(),
    getUnreadNotificationCount: vi.fn(async () => unread),
    createNotification: vi.fn(),
  };
}

describe("news refresh", () => {
  it("reads the Sources sheet", async () => {
    const fetchImpl = vi.fn(async () => new Response("key,name,url,lang,jurisdiction\nwamu,WAMU,https://wamu.org/feed/,en,District of Columbia\n"));
    const list = await loadSourcesCatalog(fetchImpl as any);
    expect(fetchImpl.mock.calls[0][0]).toBe(SOURCES_CSV_URL);
    expect(list).toMatchObject([{ id: "wamu", name: "WAMU", jurisdiction: "District of Columbia" }]);
  });
  it("in the app, includes readers' own feeds and notifies interested readers", async () => {
    const s = store();
    const ingest = vi.fn(async () => ({ articlesCreated: 3, sourcesProcessed: 2, errors: [] }));
    await refreshNews(s, sources, { ingest });
    expect((ingest.mock.calls[0][0] as NewsSource[]).map(x => x.name)).toEqual(["WAMU", "My feed"]);
    expect(s.createNotification).toHaveBeenCalledTimes(1);
    expect(s.createNotification.mock.calls[0][0]).toMatchObject({ userId: "u1", message: "3 new articles matching your interests just arrived." });
  });
  it("in the scheduled job, leaves readers' private feeds out", async () => {
    const ingest = vi.fn(async () => ({ articlesCreated: 0, sourcesProcessed: 1, errors: [] }));
    const s = store();
    await refreshNews(s, sources, { includeReaderSources: false, ingest });
    expect((ingest.mock.calls[0][0] as NewsSource[]).map(x => x.name)).toEqual(["WAMU"]);
    expect(s.createNotification).not.toHaveBeenCalled();
  });
  it("doesn't pile up notifications past 20 unread", async () => {
    const s = store(20);
    await refreshNews(s, sources, { ingest: async () => ({ articlesCreated: 1, sourcesProcessed: 1, errors: [] }) });
    expect(s.createNotification).not.toHaveBeenCalled();
  });
});
