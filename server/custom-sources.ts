import type { Express } from "express";
import { createHash } from "crypto";
import { lookup } from "dns/promises";
import { isIP } from "net";
import Parser from "rss-parser";
import { z } from "zod";
import { sql } from "drizzle-orm";
import { db } from "./db";
import { storage } from "./storage";
import { ingestNewsSources, type NewsSource } from "./news-feeds";
import { socialFeedUrl } from "./social-feeds";

const MAX_SOURCES = 10;
const MAX_BYTES = 2_000_000;
const TIMEOUT_MS = 10_000;
const COMMON_PATHS = ["/feed/", "/rss.xml", "/feed.xml", "/rss", "/atom.xml", "/index.xml", "/feed"];
const parser = new Parser();

export type CustomSource = { name: string; url: string };

function privateAddress(ip: string): boolean {
  if (isIP(ip) === 6) {
    const v = ip.toLowerCase();
    return v === "::1" || v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe80") || v.startsWith("::ffff:") && privateAddress(v.slice(7));
  }
  const [a, b] = ip.split(".").map(Number);
  return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
}

/** Only public web addresses: no localhost, private networks or odd ports. */
type Resolver = (host: string) => Promise<string[]>;
const dnsResolve: Resolver = async host => (await lookup(host, { all: true })).map(entry => entry.address);

export async function assertPublicUrl(raw: string, resolve: Resolver = dnsResolve): Promise<URL> {
  const url = new URL(/^https?:\/\//i.test(raw.trim()) ? raw.trim() : `https://${raw.trim()}`);
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) throw new Error("Use a normal web address.");
  if (url.port && !["80", "443"].includes(url.port)) throw new Error("Use a normal web address.");
  const host = url.hostname.toLowerCase();
  if (!host.includes(".") || host.endsWith(".local") || host.endsWith(".internal") || host === "localhost") throw new Error("Use a public web address.");
  const addresses = isIP(host) ? [host] : await resolve(host);
  if (!addresses.length || addresses.some(privateAddress)) throw new Error("Use a public web address.");
  return url;
}

type Fetcher = (url: string) => Promise<{ text: string; contentType: string; finalUrl: string }>;

const defaultFetch: Fetcher = async (url) => {
  await assertPublicUrl(url);
  const response = await fetch(url, {
    redirect: "follow",
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: { "User-Agent": "Citizai/1.0 (news feed reader)", Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml, text/html;q=0.8" },
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  await assertPublicUrl(response.url || url); // redirects must stay public too
  const text = (await response.text()).slice(0, MAX_BYTES);
  return { text, contentType: response.headers.get("content-type") || "", finalUrl: response.url || url };
};

const looksLikeFeed = (text: string) => /<(rss|feed|rdf:RDF)[\s>]/i.test(text.slice(0, 5000));

async function tryFeed(url: string, fetcher: Fetcher): Promise<CustomSource | null> {
  try {
    const { text, finalUrl } = await fetcher(url);
    if (!looksLikeFeed(text)) return null;
    const feed = await parser.parseString(text);
    if (!feed.items?.length) return null;
    return { url: finalUrl, name: (feed.title || new URL(finalUrl).hostname).trim().slice(0, 80) };
  } catch {
    return null;
  }
}

/** A site or feed address → its RSS/Atom feed, or null when the site has none. */
export async function discoverFeed(input: string, fetcher: Fetcher = defaultFetch, resolve: Resolver = dnsResolve): Promise<CustomSource | null> {
  // Bluesky and Mastodon profiles (by address or handle) have their own RSS feeds.
  const social = socialFeedUrl(input);
  if (social) {
    const found = await tryFeed((await assertPublicUrl(social, resolve)).toString(), fetcher);
    if (found || /^@/.test(input.trim())) return found;
  }
  const start = (await assertPublicUrl(input, resolve)).toString();
  let page: { text: string; finalUrl: string } | null = null;
  try { page = await fetcher(start); } catch { /* try the usual paths below */ }
  if (page && looksLikeFeed(page.text)) return tryFeed(start, fetcher);
  if (page) {
    // <link rel="alternate" type="application/rss+xml" href="…"> in the page head
    const links = [...page.text.matchAll(/<link\b[^>]*>/gi)].map(match => match[0])
      .filter(tag => /rel=["']?alternate/i.test(tag) && /type=["']?application\/(rss|atom)\+xml/i.test(tag))
      .map(tag => tag.match(/href=["']([^"']+)["']/i)?.[1]).filter((href): href is string => !!href);
    for (const href of links.slice(0, 3)) {
      const found = await tryFeed(new URL(href, page.finalUrl).toString(), fetcher);
      if (found) return found;
    }
  }
  const origin = new URL(page?.finalUrl || start).origin;
  for (const path of COMMON_PATHS) {
    const found = await tryFeed(origin + path, fetcher);
    if (found) return found;
  }
  return null;
}

/** NewsSource entries for readers' own feeds; their stories stay private to those readers. */
export function customNewsSources(lists: Array<CustomSource[] | null | undefined>): NewsSource[] {
  const byUrl = new Map<string, CustomSource>();
  for (const list of lists) for (const source of list ?? []) if (!byUrl.has(source.url)) byUrl.set(source.url, source);
  return [...byUrl.values()].map(source => ({
    id: `custom-${createHash("sha256").update(source.url).digest("hex").slice(0, 12)}`,
    name: source.name, url: source.url, description: source.name, language: "en", custom: true,
  }));
}

const urlBody = z.object({ url: z.string().trim().min(3).max(500) });

export function registerCustomSourceRoutes(app: Express) {
  // /api/user/* already requires sign-in and that :userId is the signed-in reader.
  app.get("/api/user/:userId/custom-sources", (req, res) => {
    res.json(req.dbUser?.customSources ?? []);
  });

  app.post("/api/user/:userId/custom-sources", async (req, res) => {
    const user = req.dbUser;
    if (!user) return res.status(403).json({ error: "Forbidden" });
    let input: string;
    try { input = urlBody.parse(req.body).url; } catch { return res.status(400).json({ error: "Enter a web address." }); }
    const current = user.customSources ?? [];
    if (current.length >= MAX_SOURCES) return res.status(400).json({ error: `You can add up to ${MAX_SOURCES} sources.` });
    let found: CustomSource | null;
    try {
      found = await discoverFeed(input);
    } catch (error) {
      return res.status(400).json({ error: error instanceof Error ? error.message : "That address didn't work." });
    }
    if (!found) {
      // Keep a record so Pasquines can review sites without a feed.
      try { if (db) await db.execute(sql`INSERT INTO source_suggestions (user_id, url) VALUES (${user.id}, ${input})`); } catch { /* optional */ }
      return res.json({ status: "no-feed", url: input });
    }
    const sources = current.some(source => source.url === found!.url) ? current : [...current, found];
    const updated = await storage.updateCustomSources(user.id, sources);
    // Pull the first stories now so the reader sees them right away.
    try { await ingestNewsSources(customNewsSources([[found]]), storage); } catch { /* next refresh will retry */ }
    res.json({ status: "added", source: found, sources: updated?.customSources ?? sources });
  });

  app.delete("/api/user/:userId/custom-sources", async (req, res) => {
    const user = req.dbUser;
    if (!user) return res.status(403).json({ error: "Forbidden" });
    let url: string;
    try { url = urlBody.parse(req.body).url; } catch { return res.status(400).json({ error: "Missing source." }); }
    const sources = (user.customSources ?? []).filter(source => source.url !== url);
    const updated = await storage.updateCustomSources(user.id, sources);
    res.json({ sources: updated?.customSources ?? sources });
  });
}
