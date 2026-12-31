import type { Express, NextFunction, Request, RequestHandler, Response } from "express";
import { createHash, randomBytes } from "node:crypto";
import { getAuth, clerkClient } from "@clerk/express";
import { sql } from "drizzle-orm";
import { db } from "./db";
import { locationJurisdiction } from "@shared/legislation";
import { requireAuth } from "./middlewares/requireAuth";
import { PUBLIC_PLACES } from "./public-pages";
import { spendToday } from "./ai-budget";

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
  ["POST", /^\/api\/feedback$/, "Feedback sent"],
  ["GET", /^\/api\/civic-events$/, "Civic calendar opened"],
  ["POST", /^\/api\/civic-events$/, "Calendar event added"],
  ["PATCH", /^\/api\/civic-events\/[^/]+\/share$/, "Calendar event shared"],
  ["POST", /^\/api\/calendar-sources(\/upload)?$/, "Calendar source added"],
  ["GET", /^\/api\/records\/open-for-comment$/, "Open for comment list"],
  ["GET", /^\/api\/local-government\/mine$/, "Local government card"],
  ["GET", /^\/api\/anc\/mine$/, "ANC lookup"],
  ["GET", /^\/api\/tribal-nations\/mine$/, "Tribal nations card"],
  ["POST", /^\/api\/push\/subscribe$/, "Push alerts turned on"],
  ["POST", /^\/api\/push\/unsubscribe$/, "Push alerts turned off"],
  ["POST", /^\/api\/push\/reminders$/, "Phone reminder set"],
  ["GET", /^\/api\/feed\/meetings$/, "Meeting cards in the feed"],
  ["GET", /^\/api\/account\/export$/, "Data download"],
  ["POST", /^\/api\/civic-feed\/check$/, "Civic feed checker"],
  // Public, outside the app. Feed readers poll, so these count requests, not people.
  ["GET", /^\/feeds\/news(\/[^/]+)?\.xml$/, "News RSS feed requested"],
  ["GET", /^\/feeds\/calendar\/[^/]+\.ics$/, "Calendar feed (.ics) requested"],
  ["GET", /^\/feeds\/calendar\/[^/]+\.json$/, "Civic feed (JSON) requested"],
  ["GET", /^\/(es\/)?credits$/, "Credits page viewed"],
  ["POST", /^\/api\/user\/[^/]+\/complete-onboarding$/, "Sign-up finished"],
];

/** Public place pages (citiz.ai/guam, /es/guam/meetings…), counted as one feature per language. */
const PLACE_PAGE = new RegExp(`^/(es/)?(?:places|${PUBLIC_PLACES.map(p => p.slug).join("|")})(?:/[^/]+){0,2}/?$`);
/** Explore's tools, each counted under its own name ("Explore: air-quality"). */
const EXPLORE_TOOL = /^\/api\/civic\/([a-z0-9-]+)$/;

export function usageEvent(method: string, path: string): string | null {
  const listed = USAGE_EVENTS.find(([m, pattern]) => m === method && pattern.test(path))?.[2];
  if (listed) return listed;
  if (method === "GET") {
    const page = path.match(PLACE_PAGE);
    if (page) return page[1] ? "Public place page viewed (Spanish)" : "Public place page viewed (English)";
  }
  const tool = method === "POST" ? path.match(EXPLORE_TOOL) : null;
  return tool ? `Explore: ${tool[1]}` : null;
}

const pending = new Map<string, number>();
const today = () => new Date().toISOString().slice(0, 10);

// --- Right now ----------------------------------------------------------------
// A live view for the team, like an analytics "realtime" page. Held in this
// server's memory for 30 minutes and never written anywhere. Readers are
// counted with a one-way hash salted with a random value made at start-up,
// so the hashes can't be matched to accounts; only totals leave this file.

const WINDOW_MINUTES = 30;
const MINUTE = 60_000;
const SALT = randomBytes(16).toString("hex");
type Bucket = { events: Map<string, number>; readers: Map<string, string | null>; actions: number };
const buckets = new Map<number, Bucket>();
const latest: Array<{ at: number; event: string }> = [];
const PLACE_NAMES: Record<string, string> = Object.fromEntries(PUBLIC_PLACES.map(place => [place.code, place.name.en]));

export function placeName(location: string | null | undefined): string | null {
  const j = locationJurisdiction(location);
  return j ? PLACE_NAMES[j] ?? null : location ? "Elsewhere" : null;
}

const readerKey = (id: string) => createHash("sha256").update(SALT + id).digest("hex").slice(0, 16);

function prune(now: number) {
  const oldest = Math.floor(now / MINUTE) - WINDOW_MINUTES + 1;
  for (const minute of buckets.keys()) if (minute < oldest) buckets.delete(minute);
  while (latest.length && latest[0].at < now - WINDOW_MINUTES * MINUTE) latest.shift();
}

/** One successful request: which feature (if any), and the signed-in reader (if any). */
export function recordRealtime(now: number, event: string | null, readerId: string | null, place: string | null) {
  if (!event && !readerId) return;
  const minute = Math.floor(now / MINUTE);
  let bucket = buckets.get(minute);
  if (!bucket) buckets.set(minute, bucket = { events: new Map(), readers: new Map(), actions: 0 });
  bucket.actions++;
  if (event) {
    bucket.events.set(event, (bucket.events.get(event) ?? 0) + 1);
    latest.push({ at: now, event });
    if (latest.length > 50) latest.shift();
  }
  if (readerId) bucket.readers.set(readerKey(readerId), place);
  prune(now);
}

export function realtimeSummary(now = Date.now()) {
  prune(now);
  const current = Math.floor(now / MINUTE);
  const places = new Map<string, string | null>();
  const events: Record<string, number> = {};
  const minutes = [];
  for (let minute = current - WINDOW_MINUTES + 1; minute <= current; minute++) {
    const bucket = buckets.get(minute);
    // A reader's known place wins over a request that didn't load their profile.
    for (const [key, place] of bucket?.readers ?? []) if (place || !places.has(key)) places.set(key, place);
    for (const [event, count] of bucket?.events ?? []) events[event] = (events[event] ?? 0) + count;
    minutes.push({ minute: new Date(minute * MINUTE).toISOString(), readers: bucket?.readers.size ?? 0, actions: bucket?.actions ?? 0 });
  }
  const byPlace: Record<string, number> = {};
  for (const place of places.values()) byPlace[place ?? "Not set"] = (byPlace[place ?? "Not set"] ?? 0) + 1;
  return {
    now: new Date(now).toISOString(),
    windowMinutes: WINDOW_MINUTES,
    activeReaders: places.size,
    minutes,
    byEvent: Object.entries(events).sort((a, b) => b[1] - a[1]).map(([event, count]) => ({ event, count })),
    byPlace,
    latest: latest.slice(-12).reverse().map(item => ({ at: new Date(item.at).toISOString(), event: item.event })),
  };
}
export function clearRealtime() { buckets.clear(); latest.length = 0; }

/** Counts successful uses of the features above (daily totals, flushed every
 *  minute) and feeds the live view. The team's own dashboard calls don't count. */
export const countUsage: RequestHandler = (req: Request, res: Response, next: NextFunction) => {
  if (req.path.startsWith("/api/admin/")) return next();
  const inApp = req.path.startsWith("/api/");
  const event = usageEvent(req.method, req.path);
  if (!inApp && !event) return next();
  res.on("finish", () => {
    if (res.statusCode >= 400) return;
    if (event) {
      const key = `${today()}|${event}`;
      pending.set(key, (pending.get(key) ?? 0) + 1);
    }
    // The live view is for use of the app itself; public pages and feeds only add to the daily totals.
    if (!inApp) return;
    let readerId: string | null = null;
    try { readerId = getAuth(req).userId ?? null; } catch { /* signed out */ }
    recordRealtime(Date.now(), event, readerId, req.dbUser ? placeName(req.dbUser.location) : null);
  });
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

/** Verified @pasquines.us addresses, plus any listed in ADMIN_EMAILS (comma separated,
 *  set as a secret so outside addresses stay out of the public code). */
export function isAdminEmail(email: string, allow = process.env.ADMIN_EMAILS) {
  const address = email.trim().toLowerCase();
  const list = (allow ?? "").split(",").map(item => item.trim().toLowerCase()).filter(Boolean);
  return address.endsWith("@pasquines.us") || list.includes(address);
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

  const [articles] = await rows(sql`SELECT count(*)::int AS total, count(*) FILTER (WHERE created_at > now() - interval '1 day')::int AS last_day FROM articles WHERE custom_feed_url IS NULL`);
  const legislation = await rows(sql`SELECT i.id, i.last_success_at, i.error, (SELECT count(*)::int FROM legislative_records r WHERE r.jurisdiction = i.id) AS bills
    FROM legislative_imports i ORDER BY i.id`).catch(() => []);
  const ai = await rows(sql`SELECT scope, count(*)::int AS outputs FROM shared_ai_outputs WHERE created_at > now() - make_interval(days => ${days}) GROUP BY scope ORDER BY outputs DESC`).catch(() => []);
  const [counts] = await rows(sql`SELECT
      (SELECT count(*)::int FROM civic_positions) AS positions,
      (SELECT count(*)::int FROM issue_reports) AS reports,
      (SELECT count(*)::int FROM civic_events WHERE created_by IS NOT NULL) AS calendar_events,
      (SELECT count(*)::int FROM source_suggestions) AS source_suggestions`).catch(() => [{}]);
  // Sign-up completion: how many accounts reached each step. Counted in the database; no values leave it.
  const filled = (column: string) => sql`count(*) FILTER (WHERE NULLIF(trim(${sql.identifier(column)}), '') IS NOT NULL)::int`;
  const [signup] = await rows(sql`SELECT count(*)::int AS accounts,
      count(*) FILTER (WHERE onboarding_complete)::int AS onboarded,
      ${filled("location")} AS with_place, ${filled("street_address")} AS street_address, ${filled("occupation")} AS occupation,
      ${filled("party_affiliation")} AS party, ${filled("voter_registration_status")} AS voter_status
    FROM users`).catch(() => [{}]);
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
    signup: {
      accounts: signup?.accounts ?? 0,
      finishedOnboarding: signup?.onboarded ?? 0,
      setAPlace: signup?.with_place ?? 0,
      addedStreetAddress: signup?.street_address ?? 0,
      addedOccupation: signup?.occupation ?? 0,
      addedParty: signup?.party ?? 0,
      addedVoterStatus: signup?.voter_status ?? 0,
    },
    places: tally(users.map(u => placeName(u.location))),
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
    aiToday: await spendToday().catch(() => null),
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
  app.get("/api/admin/realtime", requireAuth, requireAdmin, (_req, res) => {
    res.set("Cache-Control", "no-store").json(realtimeSummary());
  });
}
