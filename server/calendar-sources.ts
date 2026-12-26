import { createHash } from "node:crypto";
import express, { type Express } from "express";
import { and, eq, lt, isNotNull, or, isNull } from "drizzle-orm";
import { z } from "zod";
import { db } from "./db";
import { calendarSources, civicEvents, type CalendarSource } from "@shared/schema";
import { jurisdictions } from "@shared/legislation";
import { requireAuth } from "./middlewares/requireAuth";
import { assertPublicUrl, parseCalendar, jurisdictionZones, type ParsedCalendar } from "./calendar-import";
import { parseCivicFeed } from "./civic-feed";

const MAX_BYTES = 2 * 1024 * 1024;
const MAX_SOURCES_PER_USER = 25;
const REFRESH_AFTER_MS = 6 * 60 * 60 * 1000;

let schemaReady: Promise<void> | null = null;

/** Adds the calendar columns and table if a database predates them. Safe to run repeatedly. */
export function ensureCalendarSchema(): Promise<void> {
  if (!process.env.DATABASE_URL) return Promise.resolve();
  schemaReady ??= (async () => {
    const statements = [
      "ALTER TABLE civic_events ADD COLUMN IF NOT EXISTS jurisdiction text",
      "ALTER TABLE civic_events ADD COLUMN IF NOT EXISTS source_id varchar",
      "CREATE INDEX IF NOT EXISTS idx_civic_events_source_id ON civic_events (source_id)",
      `CREATE TABLE IF NOT EXISTS calendar_sources (
        id varchar PRIMARY KEY DEFAULT gen_random_uuid(), user_id varchar NOT NULL, title text NOT NULL,
        url text, kind text NOT NULL, jurisdiction text, event_count integer NOT NULL DEFAULT 0,
        last_fetched_at timestamp, last_error text, created_at timestamp DEFAULT now())`,
      "CREATE INDEX IF NOT EXISTS idx_calendar_sources_user_id ON calendar_sources (user_id)",
    ];
    for (const statement of statements) await db.execute(statement);
  })().catch(error => { schemaReady = null; throw error; });
  return schemaReady;
}

export async function fetchCalendarText(raw: string): Promise<string> {
  let url = await assertPublicUrl(raw);
  for (let hop = 0; hop < 4; hop++) {
    const response = await fetch(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(15_000),
      headers: {
        "User-Agent": "Citizai/1.0 (civic calendar import)",
        Accept: "text/calendar, application/rss+xml, application/atom+xml, application/feed+json, application/xml, text/xml;q=0.9, application/json;q=0.8, */*;q=0.5",
      },
    });
    if (response.status >= 300 && response.status < 400 && response.headers.get("location")) {
      url = await assertPublicUrl(new URL(response.headers.get("location")!, url).toString());
      continue;
    }
    if (!response.ok) throw new Error(`The site answered ${response.status}`);
    const declared = Number(response.headers.get("content-length") || 0);
    if (declared > MAX_BYTES) throw new Error("That calendar is larger than 2 MB");
    const reader = response.body?.getReader();
    if (!reader) return "";
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BYTES) { await reader.cancel(); throw new Error("That calendar is larger than 2 MB"); }
      chunks.push(value);
    }
    return Buffer.concat(chunks).toString("utf8");
  }
  throw new Error("Too many redirects");
}

function eventId(sourceId: string, uid: string) {
  return `import-${sourceId.slice(0, 8)}-${createHash("sha1").update(`${sourceId}|${uid}`).digest("hex").slice(0, 20)}`;
}

/** Replaces a source's events with a freshly parsed copy. */
async function storeEvents(source: CalendarSource, parsed: ParsedCalendar) {
  await db.transaction(async tx => {
    await tx.delete(civicEvents).where(eq(civicEvents.sourceId, source.id));
    const rows = parsed.events.map(event => ({
      id: eventId(source.id, event.uid),
      title: event.title.slice(0, 300),
      description: event.description,
      date: event.date,
      time: event.time,
      location: event.location?.slice(0, 300) ?? null,
      type: "Imported",
      url: event.url,
      isNational: false,
      jurisdiction: source.jurisdiction,
      sourceId: source.id,
      createdBy: source.userId,
    }));
    for (let i = 0; i < rows.length; i += 100) {
      await tx.insert(civicEvents).values(rows.slice(i, i + 100)).onConflictDoNothing();
    }
    await tx.update(calendarSources)
      .set({ eventCount: rows.length, lastFetchedAt: new Date(), lastError: null, kind: parsed.kind })
      .where(eq(calendarSources.id, source.id));
  });
}

async function refreshSource(source: CalendarSource) {
  if (!source.url) return;
  try {
    const text = await fetchCalendarText(source.url);
    await storeEvents(source, await parseCalendar(text, { defaultZone: jurisdictionZones[source.jurisdiction ?? ""] }));
  } catch (error) {
    await db.update(calendarSources)
      .set({ lastFetchedAt: new Date(), lastError: error instanceof Error ? error.message.slice(0, 300) : "Refresh failed" })
      .where(eq(calendarSources.id, source.id));
  }
}

const refreshing = new Set<string>();

/** Refreshes a user's linked calendars that are older than six hours, without blocking the request. */
export function refreshStaleSources(userId: string) {
  if (refreshing.has(userId)) return;
  refreshing.add(userId);
  void (async () => {
    try {
      await ensureCalendarSchema();
      const stale = await db.select().from(calendarSources).where(and(
        eq(calendarSources.userId, userId),
        isNotNull(calendarSources.url),
        or(isNull(calendarSources.lastFetchedAt), lt(calendarSources.lastFetchedAt, new Date(Date.now() - REFRESH_AFTER_MS))),
      ));
      for (const source of stale) await refreshSource(source);
    } catch (error) {
      console.error("Calendar refresh error:", error);
    } finally {
      refreshing.delete(userId);
    }
  })();
}

const jurisdictionField = z.enum(jurisdictions).nullable().optional();

export function registerCalendarSourceRoutes(app: Express) {
  ensureCalendarSchema().catch(error => console.error("Calendar schema setup failed:", error));

  app.get("/api/calendar-sources", requireAuth, async (req, res) => {
    try {
      await ensureCalendarSchema();
      const sources = await db.select().from(calendarSources)
        .where(eq(calendarSources.userId, req.dbUser!.id)).orderBy(calendarSources.createdAt);
      res.json(sources);
    } catch (error) {
      console.error("List calendar sources error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  const create = async (userId: string, input: { title: string; url: string | null; jurisdiction: string | null }, parsed: ParsedCalendar) => {
    await ensureCalendarSchema();
    const existing = await db.select({ id: calendarSources.id }).from(calendarSources).where(eq(calendarSources.userId, userId));
    if (existing.length >= MAX_SOURCES_PER_USER) throw Object.assign(new Error(`You can import up to ${MAX_SOURCES_PER_USER} calendars`), { status: 400 });
    const [source] = await db.insert(calendarSources).values({
      userId, title: input.title, url: input.url, kind: parsed.kind, jurisdiction: input.jurisdiction,
    }).returning();
    await storeEvents(source, parsed);
    const [saved] = await db.select().from(calendarSources).where(eq(calendarSources.id, source.id));
    return saved;
  };

  const fail = (res: express.Response, error: unknown, fallback: string) => {
    const status = (error as { status?: number }).status ?? 400;
    res.status(status).json({ error: error instanceof Error ? error.message : fallback });
  };

  // Civic feed checker for newsrooms and agencies: reads a published feed and reports what Citizai would import.
  // Public (no account needed), stores nothing, and limited per address so it can't be used to hammer other sites.
  const checks = new Map<string, number[]>();
  app.post("/api/civic-feed/check", async (req, res) => {
    const key = req.ip ?? "unknown";
    const recent = (checks.get(key) ?? []).filter(at => Date.now() - at < 60_000);
    if (recent.length >= 10) return res.status(429).json({ error: "Too many checks. Try again in a minute." });
    checks.set(key, [...recent, Date.now()]);
    if (checks.size > 5000) checks.clear();
    try {
      const { url } = z.object({ url: z.string().min(1).max(2000) }).parse(req.body);
      const body = await fetchCalendarText((await assertPublicUrl(url)).toString());
      const result = parseCivicFeed(body);
      res.set("Cache-Control", "no-store").json({
        title: result.title,
        calendarEvents: result.events.length,
        items: result.items.slice(0, 50),
        problems: result.problems.slice(0, 50),
      });
    } catch (error) {
      res.status(400).json({ error: error instanceof z.ZodError ? "Enter the feed's link." : error instanceof Error ? error.message : "Couldn't read that feed." });
    }
  });

  // Subscribe to an ICS or RSS/Atom link (or a civic feed).
  app.post("/api/calendar-sources", requireAuth, async (req, res) => {
    try {
      const body = z.object({ url: z.string().min(1).max(2000), title: z.string().max(120).optional(), jurisdiction: jurisdictionField }).parse(req.body);
      const url = (await assertPublicUrl(body.url)).toString();
      const parsed = await parseCalendar(await fetchCalendarText(url), { defaultZone: jurisdictionZones[body.jurisdiction ?? ""] });
      const title = body.title?.trim() || parsed.title || new URL(url).hostname;
      res.json(await create(req.dbUser!.id, { title, url, jurisdiction: body.jurisdiction ?? null }, parsed));
    } catch (error) {
      fail(res, error, "Couldn't import that link");
    }
  });

  // Upload an .ics file (sent as text/calendar).
  app.post("/api/calendar-sources/upload", requireAuth, express.text({ type: ["text/calendar", "text/plain"], limit: MAX_BYTES }), async (req, res) => {
    try {
      const query = z.object({ title: z.string().max(120).optional(), jurisdiction: jurisdictionField }).parse({
        title: typeof req.query.title === "string" ? req.query.title : undefined,
        jurisdiction: typeof req.query.jurisdiction === "string" && req.query.jurisdiction ? req.query.jurisdiction : null,
      });
      if (typeof req.body !== "string" || !req.body.trim()) throw new Error("Choose an .ics file");
      const parsed = await parseCalendar(req.body, { defaultZone: jurisdictionZones[query.jurisdiction ?? ""] });
      if (parsed.kind !== "ics") throw new Error("Upload an .ics calendar file");
      const title = query.title?.trim() || parsed.title || "Imported calendar";
      res.json(await create(req.dbUser!.id, { title, url: null, jurisdiction: query.jurisdiction ?? null }, parsed));
    } catch (error) {
      fail(res, error, "Couldn't import that file");
    }
  });

  app.post("/api/calendar-sources/:id/refresh", requireAuth, async (req, res) => {
    try {
      await ensureCalendarSchema();
      const [source] = await db.select().from(calendarSources)
        .where(and(eq(calendarSources.id, req.params.id), eq(calendarSources.userId, req.dbUser!.id)));
      if (!source) return res.status(404).json({ error: "Calendar not found" });
      await refreshSource(source);
      const [saved] = await db.select().from(calendarSources).where(eq(calendarSources.id, source.id));
      res.json(saved);
    } catch (error) {
      console.error("Refresh calendar source error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.delete("/api/calendar-sources/:id", requireAuth, async (req, res) => {
    try {
      await ensureCalendarSchema();
      const owned = and(eq(calendarSources.id, req.params.id), eq(calendarSources.userId, req.dbUser!.id));
      const [source] = await db.select().from(calendarSources).where(owned);
      if (!source) return res.status(404).json({ error: "Calendar not found" });
      await db.transaction(async tx => {
        await tx.delete(civicEvents).where(and(eq(civicEvents.sourceId, source.id), eq(civicEvents.createdBy, req.dbUser!.id)));
        await tx.delete(calendarSources).where(owned);
      });
      res.json({ success: true });
    } catch (error) {
      console.error("Delete calendar source error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });
}

