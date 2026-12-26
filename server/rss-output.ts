import type { Express } from "express";
import type { Article } from "@shared/schema";
import type { NewsSource } from "./news-feeds";
import { CALENDAR_PLACES } from "./calendar-output";

// Citizai's own RSS feeds, for anyone to subscribe to: the latest stories from the newsrooms
// Citizai follows, overall or for one place. Each item is the newsroom's own headline and
// excerpt, linking to the story on the newsroom's site. Readers' private feeds are never included.

export const SITE = "https://citiz.ai";
const ITEMS = 30;
const SCAN = 600; // recent stories read to fill a place's feed

export const slug = (name: string) =>
  name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const xml = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
  // Characters XML 1.0 doesn't allow.
  .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "");

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", "#39": "'", "#8217": "’", "#8216": "‘", "#8220": "“", "#8221": "”", "#8211": "–", "#8212": "—" };
/** Plain text from a feed excerpt: no tags, entities decoded, cut at a word near 280 characters. */
export function excerpt(html: string, max = 280): string {
  const text = html.replace(/<[^>]+>/g, " ").replace(/&(#?\w+);/g, (whole, name: string) => ENTITIES[name] ?? whole)
    .replace(/The post .* appeared first on .*$/i, "").replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max - 40)).trim()}…`;
}

export type FeedPlace = { name: string; slug: string };
export function feedPlaces(sources: NewsSource[]): FeedPlace[] {
  const names = [...new Set(sources.map(s => s.jurisdiction).filter((j): j is string => !!j))].sort((a, b) => a.localeCompare(b));
  return names.map(name => ({ name, slug: slug(name) }));
}

export function rssDocument(opts: { title: string; description: string; path: string; items: Article[]; sources: NewsSource[]; now?: Date }): string {
  const byName = new Map(opts.sources.map(s => [s.name.trim().toLowerCase(), s]));
  const self = `${SITE}${opts.path}`;
  const items = opts.items.map(article => {
    const source = byName.get(article.source.trim().toLowerCase());
    const description = excerpt(article.summary ?? "");
    const date = new Date(article.publishedAt as unknown as string);
    return [
      "    <item>",
      `      <title>${xml(excerpt(article.title, 300))}</title>`,
      `      <link>${xml(article.url)}</link>`,
      `      <guid isPermaLink="false">${xml(article.id)}</guid>`,
      Number.isNaN(date.getTime()) ? null : `      <pubDate>${date.toUTCString()}</pubDate>`,
      description ? `      <description>${xml(description)}</description>` : null,
      `      <source url="${xml(source?.url || SITE)}">${xml(article.source)}</source>`,
      "    </item>",
    ].filter(Boolean).join("\n");
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    `    <title>${xml(opts.title)}</title>`,
    `    <link>${SITE}/</link>`,
    `    <description>${xml(opts.description)}</description>`,
    `    <atom:link href="${xml(self)}" rel="self" type="application/rss+xml" />`,
    `    <lastBuildDate>${(opts.now ?? new Date()).toUTCString()}</lastBuildDate>`,
    "    <ttl>30</ttl>",
    ...items,
    "  </channel>",
    "</rss>",
    "",
  ].join("\n");
}

export function placeItems(articles: Article[], sources: NewsSource[], place: string): Article[] {
  const inPlace = new Set(sources.filter(s => s.jurisdiction === place).map(s => s.name.trim().toLowerCase()));
  return articles.filter(a => inPlace.has(a.source.trim().toLowerCase()));
}

export function registerRssOutput(app: Express, deps: { recent: (limit: number) => Promise<Article[]>; sources: () => Promise<NewsSource[]> }) {
  const send = (res: import("express").Response, body: string) =>
    res.type("application/rss+xml; charset=utf-8").set("Cache-Control", "public, max-age=900").send(body);

  app.get("/feeds/news.xml", async (_req, res) => {
    try {
      const [items, sources] = await Promise.all([deps.recent(ITEMS), deps.sources()]);
      send(res, rssDocument({ title: "Citizai: civic news", description: "The latest stories from the newsrooms Citizai follows. Each links to the newsroom's own site.", path: "/feeds/news.xml", items, sources }));
    } catch (error) {
      console.error("RSS output error:", error);
      res.status(503).type("text/plain").send("This feed is unavailable right now.");
    }
  });

  app.get("/feeds/news/:place.xml", async (req, res) => {
    try {
      const sources = await deps.sources();
      const place = feedPlaces(sources).find(p => p.slug === req.params.place);
      if (!place) return res.status(404).type("text/plain").send("No feed for that place. See /feeds for the list.");
      const items = placeItems(await deps.recent(SCAN), sources, place.name).slice(0, ITEMS);
      send(res, rssDocument({ title: `Citizai: ${place.name} civic news`, description: `The latest stories from the newsrooms Citizai follows for ${place.name}. Each links to the newsroom's own site.`, path: `/feeds/news/${place.slug}.xml`, items, sources }));
    } catch (error) {
      console.error("RSS output error:", error);
      res.status(503).type("text/plain").send("This feed is unavailable right now.");
    }
  });

  // A plain list of the feeds, for people and feed readers.
  app.get("/feeds", async (_req, res) => {
    try {
      const places = feedPlaces(await deps.sources());
      res.json({
        all: `${SITE}/feeds/news.xml`,
        places: places.map(p => ({ place: p.name, url: `${SITE}/feeds/news/${p.slug}.xml` })),
        // Civic calendars: the same sourced dates as the app's calendar, as .ics and as a civic feed.
        calendars: CALENDAR_PLACES.map(p => ({ place: p.name, ics: `${SITE}/feeds/calendar/${p.slug}.ics`, civicFeed: `${SITE}/feeds/calendar/${p.slug}.json` })),
      });
    } catch {
      res.status(503).json({ error: "Feeds are unavailable right now." });
    }
  });
}
