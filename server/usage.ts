import type { Express, NextFunction, Request, RequestHandler, Response } from "express";
import { getAuth, clerkClient } from "@clerk/express";
import { sql } from "drizzle-orm";
import { db } from "./db";
import { locationJurisdiction } from "@shared/legislation";
import { requireAuth } from "./middlewares/requireAuth";

// Usage for the people who run Citizai: daily totals per feature and overall
// counts. Never who did what: no user ids, places or content are recorded here,
// only "feature X was used N times on day D".

export const USAGE_EVENTS: Array<[method: string, path: RegExp, event: string]> = [
  ["GET", /^\/api\/feed\/personalized$/, "Feed loaded"],
  ["POST", /^\/api\/articles\/[^/]+\/ai$/, "Article summary or translation (AI)"],
  ["POST", /^\/api\/articles\/[^/]+\/analyze-impact$/, "How does this impact me (AI)"],
  ["POST", /^\/api\/translate$/, "Text translation (AI)"],
  ["POST", /^\/api\/ui-translate$/, "Page translation (AI)"],
  ["POST", /^\/api\/digest$/, "Digest (AI)"],
  ["POST", /^\/api\/civic\/(generate-letter|generate-petition|enhance-message|writing-help)$/, "Drafting help (AI)"],
  ["GET", /^\/api\/bills\/search$/, "Bill search"],
  ["POST", /^\/api\/civic\/legislative-updates$/, "Legislative updates"],
  ["GET", /^\/api\/officials\/mine$/, "Find officials"],
  ["GET", /^\/api\/weather\/now$/, "Weather"],
  ["GET", /^\/api\/weather\/alerts\/[a-z]{2}$/, "Weather alerts"],
  ["POST", /^\/api\/user\/[^/]+\/reports$/, "Issue logged"],
  ["POST", /^\/api\/user\/[^/]+\/positions$/, "Position saved"],
  ["POST", /^\/api\/user\/[^/]+\/custom-sources$/, "News source added"],
  ["POST", /^\/api\/comment-drafts$/, "Comment wizard used"],
];

export function usageEvent(method: string, path: string): string | null {
  return USAGE_EVENTS.find(([m, pattern]) => m === method && pattern.test(path))?.[2] ?? null;
}

const pending = new Map<string, number>();
const today = () => new Date().toISOString().slice(0, 10);

/** Counts successful uses of the features above. In memory, flushed every minute. */
export const countUsage: RequestHandler = (req: Request, res: Response, next: NextFunction) => {
  const event = usageEvent(req.method, req.path);
  if (event) {
    res.on("finish", () => {
      if (res.statusCode < 400) {
        const key = `${today()}|${event}`;
        pending.set(key, (pending.get(key) ?? 0) + 1);
      }
    });
  }
  next();
};

export async function flushUsage() {
  if (!pending.size) return;
  const rows = [...pending.entries()];
  pending.clear();
  for (const [key, count] of rows) {
    const [day, event] = key.split("|");
    await db.execute(sql`INSERT INTO usage_daily(day, event, count) VALUES(${day}, ${event}, ${count})
      ON CONFLICT(day, event) DO UPDATE SET count = usage_daily.count + excluded.count`);
  }
}

// --- Who can see it ---------------------------------------------------------

const adminCache = new Map<string, { at: number; ok: boolean }>();

/** ADMIN_EMAILS (comma separated) when set; otherwise verified @pasquines.us addresses. */
export function isAdminEmail(email: string, allow = process.env.ADMIN_EMAILS) {
  const address = email.trim().toLowerCase();
  const list = (allow ?? "").split(",").map(item => item.trim().toLowerCase()).filter(Boolean);
  return list.length ? list.includes(address) : address.endsWith("@pasquines.us");
}

/** True when the signed-in person is on the Citizai team. */
export async function isAdminRequest(req: Request): Promise<boolean> {
  const auth = getAuth(req);
  if (!auth.userId) return false;
  const hit = adminCache.get(auth.userId);
  if (hit && Date.now() - hit.at < 10 * 60 * 1000) return hit.ok;
  // Verified addresses from Clerk, never from the app's own profile fields.
  const user = await clerkClient.users.getUser(auth.userId);
  const ok = user.emailAddresses.some(e => e.verification?.status === "verified" && isAdminEmail(e.emailAddress));
  adminCache.set(auth.userId, { at: Date.now(), ok });
  return ok;
}

export const requireAdmin: RequestHandler = async (req, res, next) => {
  try {
    if (!getAuth(req).userId) return res.status(401).json({ error: "Unauthorized" });
    if (!(await isAdminRequest(req))) return res.status(403).json({ error: "Forbidden" });
    next();
  } catch (error) {
    next(error);
  }
};

// --- The numbers ------------------------------------------------------------

const rows = async (query: ReturnType<typeof sql>) => (await db.execute(query)).rows as any[];
const tally = (values: Array<string | null | undefined>) => {
  const out: Record<string, number> = {};
  for (const value of values) {
    const key = value || "Not set";
    out[key] = (out[key] ?? 0) + 1;
  }
  return out;
};

export async function usageSummary(days = 30) {
  const users = await rows(sql`SELECT location, language, ai_assistant, feed_order, onboarding_complete, created_at,
    COALESCE(json_array_length(read_later_articles), 0) AS saved, COALESCE(json_array_length(custom_sources), 0) AS own_sources FROM users`);
  const now = Date.now();
  const since = (d: number) => users.filter(u => u.created_at && now - new Date(u.created_at).getTime() < d * 86400000).length;
  const placeNames: Record<string, string> = { pr: "Puerto Rico", vi: "US Virgin Islands", gu: "Guam", mp: "Northern Mariana Islands", as: "American Samoa", dc: "DC", md: "Maryland", va: "Virginia" };

  const [articles] = await rows(sql`SELECT count(*)::int AS total, count(*) FILTER (WHERE created_at > now() - interval '1 day')::int AS last_day FROM articles WHERE custom_feed_url IS NULL`);
  const legislation = await rows(sql`SELECT i.id, i.last_success_at, i.error, (SELECT count(*)::int FROM legislative_records r WHERE r.jurisdiction = i.id) AS bills
    FROM legislative_imports i ORDER BY i.id`).catch(() => []);
  const ai = await rows(sql`SELECT scope, count(*)::int AS outputs FROM shared_ai_outputs WHERE created_at > now() - make_interval(days => ${days}) GROUP BY scope ORDER BY outputs DESC`).catch(() => []);
  const [counts] = await rows(sql`SELECT
      (SELECT count(*)::int FROM civic_positions) AS positions,
      (SELECT count(*)::int FROM issue_reports) AS reports,
      (SELECT count(*)::int FROM civic_events WHERE created_by IS NOT NULL) AS calendar_events,
      (SELECT count(*)::int FROM source_suggestions) AS source_suggestions`).catch(() => [{}]);
  const daily = await rows(sql`SELECT to_char(day, 'YYYY-MM-DD') AS day, event, count FROM usage_daily
    WHERE day > current_date - ${days}::int ORDER BY day, event`).catch(() => []);

  return {
    generatedAt: new Date().toISOString(),
    days,
    readers: {
      total: users.length,
      onboarded: users.filter(u => u.onboarding_complete).length,
      newLast7Days: since(7),
      newLast30Days: since(30),
    },
    places: tally(users.map(u => { const j = locationJurisdiction(u.location); return j ? placeNames[j] : u.location ? "Elsewhere" : null; })),
    languages: tally(users.map(u => u.language)),
    aiChoice: tally(users.map(u => u.ai_assistant)),
    feedOrder: tally(users.map(u => u.feed_order)),
    saved: {
      articlesSaved: users.reduce((sum, u) => sum + Number(u.saved || 0), 0),
      ownNewsSources: users.reduce((sum, u) => sum + Number(u.own_sources || 0), 0),
      positions: counts?.positions ?? 0,
      issueReports: counts?.reports ?? 0,
      calendarEventsAdded: counts?.calendar_events ?? 0,
      sourceSuggestions: counts?.source_suggestions ?? 0,
    },
    content: { articles: articles?.total ?? 0, articlesLastDay: articles?.last_day ?? 0 },
    legislation: legislation.map(l => ({ jurisdiction: l.id, bills: l.bills, lastSuccess: l.last_success_at, error: l.error })),
    aiOutputs: ai.map(a => ({ scope: a.scope, outputs: a.outputs })),
    daily: daily.map(d => ({ day: d.day, event: d.event, count: Number(d.count) })),
  };
}

export async function registerUsage(app: Express) {
  if (process.env.DATABASE_URL) {
    await db.execute(sql`CREATE TABLE IF NOT EXISTS usage_daily (day date NOT NULL, event text NOT NULL, count integer NOT NULL DEFAULT 0, PRIMARY KEY (day, event))`);
    setInterval(() => { flushUsage().catch(error => console.error("Usage flush error:", error)); }, 60_000).unref();
  }
  app.use(countUsage);
  app.get("/api/admin/usage", requireAuth, requireAdmin, async (req, res) => {
    try {
      const days = Math.min(Math.max(Number(req.query.days) || 30, 1), 365);
      res.set("Cache-Control", "no-store").json(await usageSummary(days));
    } catch (error) {
      console.error("Usage summary error:", error);
      res.status(500).json({ error: "Usage could not be loaded." });
    }
  });
  app.get("/api/admin/me", requireAuth, requireAdmin, (_req, res) => res.json({ admin: true }));
}
