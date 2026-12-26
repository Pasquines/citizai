// @vitest-environment node
import { describe, expect, it } from "vitest";
import express from "express";
import type { Article } from "@shared/schema";
import type { NewsSource } from "./news-feeds";
import { excerpt, feedPlaces, placeItems, registerRssOutput, rssDocument, slug } from "./rss-output";

const sources: NewsSource[] = [
  { id: "wamu", name: "WAMU", url: "https://wamu.org/feed/", language: "en", description: "", jurisdiction: "District of Columbia" },
  { id: "noticel", name: "NotiCel", url: "https://noticel.com/feed/", language: "es", description: "", jurisdiction: "Puerto Rico" },
  { id: "guam_daily_post", name: "The Guam Daily Post", url: "https://www.postguam.com/x", language: "en", description: "", jurisdiction: "Guam" },
];
const article = (id: string, source: string, title: string, summary = "", url = `https://example.com/${id}`) =>
  ({ id, title, summary, source, url, publishedAt: new Date("2026-12-20T15:00:00Z"), language: "en" }) as unknown as Article;
const items = [
  article("a", "WAMU", "Council votes on budget &amp; \"schools\"", "<p>The Council voted Tuesday.</p><p>The post X appeared first on WAMU.</p>"),
  article("b", "NotiCel", "Cierre de la PR-52", "Desvío por&nbsp;obras."),
  article("c", "The Guam Daily Post", "Tumon road work", "x".repeat(400)),
];

describe("RSS output", () => {
  it("makes place slugs and lists each place once", () => {
    expect(slug("US Virgin Islands")).toBe("us-virgin-islands");
    expect(slug("Mayagüez")).toBe("mayaguez");
    expect(feedPlaces(sources)).toEqual([
      { name: "District of Columbia", slug: "district-of-columbia" }, { name: "Guam", slug: "guam" }, { name: "Puerto Rico", slug: "puerto-rico" }]);
  });
  it("turns feed excerpts into short plain text", () => {
    expect(excerpt(items[0].summary)).toBe("The Council voted Tuesday.");
    expect(excerpt("Desvío por&nbsp;obras.")).toBe("Desvío por obras.");
    expect(excerpt("word ".repeat(100)).length).toBeLessThanOrEqual(281);
  });
  it("writes valid RSS with escaped text, links to the original and the source", () => {
    const doc = rssDocument({ title: "Citizai: civic news", description: "d", path: "/feeds/news.xml", items, sources, now: new Date("2026-12-26T00:00:00Z") });
    expect(doc).toContain("<title>Council votes on budget &amp; &quot;schools&quot;</title>");
    expect(doc).toContain("<link>https://example.com/a</link>");
    expect(doc).toContain('<guid isPermaLink="false">a</guid>');
    expect(doc).toContain('<source url="https://wamu.org/feed/">WAMU</source>');
    expect(doc).toContain("<pubDate>Sun, 20 Dec 2026 15:00:00 GMT</pubDate>");
    expect(doc).toContain('<atom:link href="https://citiz.ai/feeds/news.xml" rel="self" type="application/rss+xml" />');
    expect(doc).not.toContain("appeared first on");
    expect((doc.match(/<item>/g) ?? []).length).toBe(3);
  });
  it("keeps only the place's newsrooms in a place feed", () => {
    expect(placeItems(items, sources, "Puerto Rico").map(a => a.id)).toEqual(["b"]);
  });
  it("serves the feeds, and a 404 for unknown places", async () => {
    const app = express();
    registerRssOutput(app, { recent: async n => items.slice(0, n), sources: async () => sources });
    const server = app.listen(0);
    const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
    try {
      const all = await fetch(`${base}/feeds/news.xml`);
      expect(all.headers.get("content-type")).toContain("application/rss+xml");
      expect((await all.text()).match(/<item>/g)).toHaveLength(3);
      const pr = await (await fetch(`${base}/feeds/news/puerto-rico.xml`)).text();
      expect(pr).toContain("<title>Citizai: Puerto Rico civic news</title>");
      expect(pr.match(/<item>/g)).toHaveLength(1);
      expect((await fetch(`${base}/feeds/news/atlantis.xml`)).status).toBe(404);
      expect((await (await fetch(`${base}/feeds`)).json()).places).toHaveLength(3);
    } finally {
      server.close();
    }
  });
});
