import { describe, expect, it, vi } from "vitest";
vi.mock("./db", () => ({ db: undefined }));
import { assertPublicUrl, customNewsSources, discoverFeed } from "./custom-sources";
import { MemStorage } from "./storage";

const rss = (title: string) => `<?xml version="1.0"?><rss version="2.0"><channel><title>${title}</title><item><title>Story</title><link>https://example.org/s</link><guid>1</guid></item></channel></rss>`;
const publicDns = async () => ["93.184.216.34"];

describe("adding your own source", () => {
  it("refuses private and odd addresses", async () => {
    await expect(assertPublicUrl("http://localhost/feed", publicDns)).rejects.toThrow();
    await expect(assertPublicUrl("http://192.168.1.10/feed", publicDns)).rejects.toThrow();
    await expect(assertPublicUrl("https://example.org:8080/feed", publicDns)).rejects.toThrow();
    await expect(assertPublicUrl("https://sneaky.example", async () => ["10.0.0.5"])).rejects.toThrow();
    await expect(assertPublicUrl("example.org/news", publicDns)).resolves.toBeInstanceOf(URL);
  });

  it("finds the feed a page advertises", async () => {
    const pages: Record<string, string> = {
      "https://news.example/": `<html><head><link rel="alternate" type="application/rss+xml" href="/rss.xml"></head></html>`,
      "https://news.example/rss.xml": rss("Example News"),
    };
    const fetcher = async (url: string) => {
      if (!(url in pages)) throw new Error("404");
      return { text: pages[url], contentType: "", finalUrl: url };
    };
    expect(await discoverFeed("https://news.example/", fetcher, publicDns)).toEqual({ url: "https://news.example/rss.xml", name: "Example News" });
  });

  it("tries common feed paths, and reports sites with none", async () => {
    const fetcher = async (url: string) => {
      if (url === "https://blog.example/feed/") return { text: rss("Blog"), contentType: "", finalUrl: url };
      if (url === "https://blog.example/") return { text: "<html></html>", contentType: "", finalUrl: url };
      throw new Error("404");
    };
    expect((await discoverFeed("https://blog.example/", fetcher, publicDns))?.name).toBe("Blog");
    const none = async (url: string) => {
      if (url === "https://nofeed.example/") return { text: "<html></html>", contentType: "", finalUrl: url };
      throw new Error("404");
    };
    expect(await discoverFeed("https://nofeed.example/", none, publicDns)).toBeNull();
  });

  it("keeps a reader's own feed out of everyone else's feeds", async () => {
    const storage = new MemStorage();
    const mine = await storage.createUser({ email: "mine@example.com" });
    const other = await storage.createUser({ email: "other@example.com" });
    const [source] = customNewsSources([[{ name: "My Blog", url: "https://blog.example/feed/" }]]);
    await storage.updateCustomSources(mine.id, [{ name: "My Blog", url: source.url }]);
    await storage.createArticle({ id: "private", title: "Neighborhood note", summary: "x", source: "My Blog", url: "https://blog.example/1", publishedAt: new Date(), customFeedUrl: source.url });
    await storage.createArticle({ id: "shared", title: "Shared story", summary: "x", source: "WAMU", url: "https://wamu.org/1", publishedAt: new Date(Date.now() - 1000) });
    expect((await storage.getPersonalizedArticles(mine.id)).map(a => a.id)).toContain("private");
    expect((await storage.getPersonalizedArticles(other.id)).map(a => a.id)).toEqual(["shared"]);
    expect((await storage.getArticles()).map(a => a.id)).toEqual(["shared"]);
  });
});
