import type { Express } from "express";
import { sql } from "drizzle-orm";
import { z } from "zod";
import webpush from "web-push";
import { requireAuth } from "./middlewares/requireAuth";
import type { WeatherAlert } from "./weather-alerts";
import { toWeatherAlert } from "./weather-alerts";
import { jurisdictions, type Jurisdiction } from "@shared/legislation";
import type { CivicFeedItem } from "./civic-feed";
import { PUBLIC_PLACES, PUSH_TOPICS, type PublicPlace, type PushTopic } from "@shared/places";
export { PUSH_TOPICS, type PushTopic } from "@shared/places";

// Browser push alerts (the open Web Push standard; no paid service). Readers turn them on
// per device in Settings and choose what they want, by topic and by place: severe and extreme
// National Weather Service warnings, public meetings (the day before), deadlines and public
// comment periods (in the three days before), and road closures (headlines that mention one).
// Nothing is sent for a topic or place the reader didn't choose. A scheduled job sends them
// (scripts/send-push-alerts.ts). Off until the VAPID keys are set (VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY).

export const PUSH_SUBJECT = "mailto:context@pasquines.us";
const USER_AGENT = "Citizai (https://citiz.ai, context@pasquines.us)";
export const SEND_SEVERITIES = new Set(["Extreme", "Severe"]);
const KEEP_SENT = 300;



type Db = { execute: (query: ReturnType<typeof sql>) => Promise<{ rows: Array<Record<string, unknown>> }> };

export function pushKeys(env = process.env) {
  const publicKey = env.VAPID_PUBLIC_KEY?.trim();
  const privateKey = env.VAPID_PRIVATE_KEY?.trim();
  return publicKey && privateKey ? { publicKey, privateKey } : null;
}

export async function ensurePushTable(db: Db) {
  await db.execute(sql`CREATE TABLE IF NOT EXISTS push_subscriptions (
    endpoint text PRIMARY KEY,
    user_id varchar NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    p256dh text NOT NULL,
    auth text NOT NULL,
    sent_alert_ids jsonb NOT NULL DEFAULT '[]'::jsonb,
    created_at timestamp DEFAULT now()
  )`);
  // Devices that turned alerts on before topics existed asked for weather warnings only.
  await db.execute(sql`ALTER TABLE push_subscriptions ADD COLUMN IF NOT EXISTS topics jsonb NOT NULL DEFAULT '["weather"]'::jsonb`);
  await db.execute(sql`ALTER TABLE push_subscriptions ADD COLUMN IF NOT EXISTS places jsonb NOT NULL DEFAULT '[]'::jsonb`);
  // Reminders a reader set from a feed card. Deleted once sent, or a day after their time if they couldn't be.
  await db.execute(sql`CREATE TABLE IF NOT EXISTS push_reminders (
    user_id varchar NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    item_id text NOT NULL,
    title text NOT NULL,
    body text NOT NULL DEFAULT '',
    url text NOT NULL,
    send_at timestamptz NOT NULL,
    created_at timestamptz DEFAULT now(),
    PRIMARY KEY (user_id, item_id)
  )`);
}

export const MAX_REMINDERS = 100;
const REMINDER_HORIZON_MS = 400 * 86_400_000;

/** A reminder from a feed card: what it's about, where it links (a citiz.ai path or an https page) and when. */
export const reminderBody = z.object({
  itemId: z.string().min(1).max(200).regex(/^[\w.:#-]+$/),
  title: z.string().trim().min(1).max(200),
  body: z.string().trim().max(300).default(""),
  url: z.string().max(1000).refine(url => /^\/(?!\/)/.test(url) || /^https:\/\/[^\s]+$/.test(url), "A citiz.ai path or an https link"),
  sendAt: z.string().datetime({ offset: true }),
});

const choices = {
  topics: z.array(z.enum(PUSH_TOPICS)).max(PUSH_TOPICS.length).transform(list => [...new Set(list)]),
  places: z.array(z.enum(jurisdictions)).max(jurisdictions.length).transform(list => [...new Set(list)]),
};

const subscriptionBody = z.object({
  endpoint: z.string().url().max(1000).refine(url => url.startsWith("https://"), "Push endpoints use https"),
  keys: z.object({ p256dh: z.string().min(1).max(200), auth: z.string().min(1).max(100) }),
  // Older versions of the app only offered weather warnings.
  topics: choices.topics.default(["weather"]),
  places: choices.places.default([]),
});
const preferencesBody = z.object({ endpoint: z.string().max(1000), topics: choices.topics, places: choices.places });

export function registerPushRoutes(app: Express, deps: { db: Db; send?: typeof webpush.sendNotification; env?: NodeJS.ProcessEnv }) {
  const env = deps.env ?? process.env;
  const send = deps.send ?? webpush.sendNotification.bind(webpush);
  let ready: Promise<void> | null = null;
  const table = () => (ready ??= ensurePushTable(deps.db).catch(error => { ready = null; throw error; }));

  // The public key browsers need to subscribe. 404 means push isn't set up yet.
  app.get("/api/push/key", (_req, res) => {
    const keys = pushKeys(env);
    if (!keys) return res.status(404).json({ error: "Push alerts aren't set up yet." });
    res.set("Cache-Control", "public, max-age=3600").json({ publicKey: keys.publicKey });
  });

  app.post("/api/push/subscribe", requireAuth, async (req, res) => {
    if (!pushKeys(env)) return res.status(404).json({ error: "Push alerts aren't set up yet." });
    const parsed = subscriptionBody.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "That subscription isn't valid." });
    try {
      await table();
      const { endpoint, keys, topics, places } = parsed.data;
      await deps.db.execute(sql`INSERT INTO push_subscriptions (endpoint, user_id, p256dh, auth, topics, places)
        VALUES (${endpoint}, ${req.dbUser!.id}, ${keys.p256dh}, ${keys.auth}, ${JSON.stringify(topics)}::jsonb, ${JSON.stringify(places)}::jsonb)
        ON CONFLICT (endpoint) DO UPDATE SET user_id = EXCLUDED.user_id, p256dh = EXCLUDED.p256dh, auth = EXCLUDED.auth,
          topics = EXCLUDED.topics, places = EXCLUDED.places`);
      await deps.db.execute(sql`UPDATE users SET push_notifications = true WHERE id = ${req.dbUser!.id}`);
      res.status(204).end();
    } catch (error) {
      console.error("Push subscribe error:", error);
      res.status(503).json({ error: "Couldn't turn on alerts right now." });
    }
  });

  // What this device gets: topics and places. Only the reader's own devices.
  app.get("/api/push/preferences", requireAuth, async (req, res) => {
    const endpoint = String(req.query.endpoint ?? "");
    if (!endpoint) return res.status(400).json({ error: "Missing endpoint." });
    try {
      await table();
      const { rows } = await deps.db.execute(sql`SELECT topics, places FROM push_subscriptions WHERE endpoint = ${endpoint} AND user_id = ${req.dbUser!.id}`);
      if (!rows[0]) return res.status(404).json({ error: "Alerts aren't on for this device." });
      res.set("Cache-Control", "no-store").json({ topics: rows[0].topics ?? [], places: rows[0].places ?? [] });
    } catch (error) {
      console.error("Push preferences error:", error);
      res.status(503).json({ error: "Couldn't load alert settings right now." });
    }
  });

  app.put("/api/push/preferences", requireAuth, async (req, res) => {
    const parsed = preferencesBody.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Those alert settings aren't valid." });
    try {
      await table();
      const { endpoint, topics, places } = parsed.data;
      const { rows } = await deps.db.execute(sql`UPDATE push_subscriptions SET topics = ${JSON.stringify(topics)}::jsonb, places = ${JSON.stringify(places)}::jsonb
        WHERE endpoint = ${endpoint} AND user_id = ${req.dbUser!.id} RETURNING endpoint`);
      if (!rows[0]) return res.status(404).json({ error: "Alerts aren't on for this device." });
      res.status(204).end();
    } catch (error) {
      console.error("Push preferences error:", error);
      res.status(503).json({ error: "Couldn't save alert settings right now." });
    }
  });

  app.post("/api/push/unsubscribe", requireAuth, async (req, res) => {
    const endpoint = z.object({ endpoint: z.string().max(1000) }).safeParse(req.body);
    if (!endpoint.success) return res.status(400).json({ error: "Missing endpoint." });
    try {
      await table();
      await deps.db.execute(sql`DELETE FROM push_subscriptions WHERE endpoint = ${endpoint.data.endpoint} AND user_id = ${req.dbUser!.id}`);
      const left = await deps.db.execute(sql`SELECT 1 FROM push_subscriptions WHERE user_id = ${req.dbUser!.id} LIMIT 1`);
      if (left.rows.length === 0) await deps.db.execute(sql`UPDATE users SET push_notifications = false WHERE id = ${req.dbUser!.id}`);
      res.status(204).end();
    } catch (error) {
      console.error("Push unsubscribe error:", error);
      res.status(503).json({ error: "Couldn't turn off alerts right now." });
    }
  });

  // Reminders from feed cards. One per item: setting another time replaces it.
  app.get("/api/push/reminders", requireAuth, async (req, res) => {
    try {
      await table();
      const { rows } = await deps.db.execute(sql`SELECT item_id, send_at FROM push_reminders WHERE user_id = ${req.dbUser!.id} AND send_at > now() ORDER BY send_at`);
      res.set("Cache-Control", "no-store").json(rows.map(row => ({ itemId: String(row.item_id), sendAt: new Date(row.send_at as string).toISOString() })));
    } catch (error) {
      console.error("Push reminders error:", error);
      res.status(503).json({ error: "Couldn't load reminders right now." });
    }
  });

  app.post("/api/push/reminders", requireAuth, async (req, res) => {
    if (!pushKeys(env)) return res.status(404).json({ error: "Push alerts aren't set up yet." });
    const parsed = reminderBody.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "That reminder isn't valid." });
    const { itemId, title, body, url, sendAt } = parsed.data;
    const at = new Date(sendAt);
    if (at.getTime() <= Date.now() || at.getTime() > Date.now() + REMINDER_HORIZON_MS) return res.status(400).json({ error: "Pick a time that's still ahead." });
    try {
      await table();
      const devices = await deps.db.execute(sql`SELECT 1 FROM push_subscriptions WHERE user_id = ${req.dbUser!.id} LIMIT 1`);
      if (!devices.rows.length) return res.status(409).json({ error: "Turn on alerts on this device first." });
      const pending = await deps.db.execute(sql`SELECT count(*)::int AS n FROM push_reminders WHERE user_id = ${req.dbUser!.id} AND item_id <> ${itemId}`);
      if (Number(pending.rows[0]?.n ?? 0) >= MAX_REMINDERS) return res.status(429).json({ error: `You can have up to ${MAX_REMINDERS} reminders at a time.` });
      await deps.db.execute(sql`INSERT INTO push_reminders (user_id, item_id, title, body, url, send_at)
        VALUES (${req.dbUser!.id}, ${itemId}, ${title}, ${body}, ${url}, ${at.toISOString()})
        ON CONFLICT (user_id, item_id) DO UPDATE SET title = EXCLUDED.title, body = EXCLUDED.body, url = EXCLUDED.url, send_at = EXCLUDED.send_at`);
      res.status(204).end();
    } catch (error) {
      console.error("Push reminder error:", error);
      res.status(503).json({ error: "Couldn't set the reminder right now." });
    }
  });

  app.delete("/api/push/reminders/:itemId", requireAuth, async (req, res) => {
    try {
      await table();
      await deps.db.execute(sql`DELETE FROM push_reminders WHERE user_id = ${req.dbUser!.id} AND item_id = ${String(req.params.itemId).slice(0, 200)}`);
      res.status(204).end();
    } catch (error) {
      console.error("Push reminder error:", error);
      res.status(503).json({ error: "Couldn't remove the reminder right now." });
    }
  });

  // Lets a reader check that alerts reach this device.
  app.post("/api/push/test", requireAuth, async (req, res) => {
    const keys = pushKeys(env);
    if (!keys) return res.status(404).json({ error: "Push alerts aren't set up yet." });
    try {
      await table();
      const { rows } = await deps.db.execute(sql`SELECT endpoint, p256dh, auth FROM push_subscriptions WHERE user_id = ${req.dbUser!.id}`);
      if (rows.length === 0) return res.status(404).json({ error: "Turn on alerts on this device first." });
      const spanish = req.dbUser!.language === "es";
      const payload = JSON.stringify({
        title: "Citizai",
        body: spanish ? "Las alertas llegan a este dispositivo." : "Alerts reach this device.",
        url: "/", tag: "citizai-test",
      });
      const options = { vapidDetails: { subject: PUSH_SUBJECT, ...keys }, TTL: 60 };
      await Promise.allSettled(rows.map(row => send({ endpoint: String(row.endpoint), keys: { p256dh: String(row.p256dh), auth: String(row.auth) } }, payload, options)));
      res.status(204).end();
    } catch (error) {
      console.error("Push test error:", error);
      res.status(503).json({ error: "Couldn't send a test right now." });
    }
  });
}

// ── The scheduled sender ────────────────────────────────────────────────────

export type PushTarget = {
  endpoint: string; p256dh: string; auth: string; userId: string; location: string | null; language: string | null; sent: string[];
  topics?: PushTopic[]; places?: Jurisdiction[];
};
/** Weather warnings go only to devices that chose them (devices from before topics existed did). */
export const wantsTopic = (target: PushTarget, topic: PushTopic) => (target.topics ?? ["weather"]).includes(topic);

/** Active NWS alerts at a point, real ones only. */
export async function alertsAtPoint(lat: number, lon: number, fetchImpl: typeof fetch = fetch): Promise<WeatherAlert[]> {
  const response = await fetchImpl(`https://api.weather.gov/alerts/active?point=${lat.toFixed(4)},${lon.toFixed(4)}&status=actual`, {
    headers: { "User-Agent": USER_AGENT, Accept: "application/geo+json" },
  });
  if (!response.ok) throw new Error(`NWS alerts ${response.status}`);
  const body = await response.json();
  return (Array.isArray(body?.features) ? body.features : []).map(toWeatherAlert).filter((a: WeatherAlert | null): a is WeatherAlert => a !== null);
}

/** Which alerts to send this device: severe or extreme, not sent before. */
export function alertsToSend(alerts: WeatherAlert[], sent: string[]): WeatherAlert[] {
  const done = new Set(sent);
  return alerts.filter(a => SEND_SEVERITIES.has(a.severity) && !done.has(a.id));
}

export function alertPayload(alert: WeatherAlert) {
  return JSON.stringify({
    title: alert.event,
    body: alert.headline,
    url: "/",
    tag: alert.id,
    source: alert.sender,
  });
}

export async function sendWeatherAlerts(deps: {
  targets: PushTarget[];
  locate: (location: string) => Promise<{ lat: number; lon: number } | null>;
  alerts: (lat: number, lon: number) => Promise<WeatherAlert[]>;
  send: (target: PushTarget, payload: string) => Promise<void>;
  saveSent: (endpoint: string, sent: string[]) => Promise<void>;
  remove: (endpoint: string) => Promise<void>;
}) {
  const points = new Map<string, Promise<{ lat: number; lon: number } | null>>();
  const atPoint = new Map<string, Promise<WeatherAlert[]>>();
  let sentCount = 0, removed = 0, skipped = 0;
  for (const target of deps.targets) {
    if (!target.location) { skipped++; continue; }
    const key = target.location.trim().toLowerCase();
    if (!points.has(key)) points.set(key, deps.locate(target.location).catch(() => null));
    const point = await points.get(key);
    if (!point) { skipped++; continue; }
    const pointKey = `${point.lat.toFixed(3)},${point.lon.toFixed(3)}`;
    if (!atPoint.has(pointKey)) atPoint.set(pointKey, deps.alerts(point.lat, point.lon).catch(() => []));
    const due = alertsToSend(await atPoint.get(pointKey)!, target.sent);
    if (due.length === 0) continue;
    const delivered: string[] = [];
    let gone = false;
    for (const alert of due) {
      try {
        await deps.send(target, alertPayload(alert));
        delivered.push(alert.id);
        sentCount++;
      } catch (error) {
        const status = (error as { statusCode?: number }).statusCode;
        // 404 and 410: the browser dropped this subscription.
        if (status === 404 || status === 410) { gone = true; break; }
      }
    }
    if (gone) { await deps.remove(target.endpoint); removed++; continue; }
    if (delivered.length) await deps.saveSent(target.endpoint, [...target.sent, ...delivered].slice(-KEEP_SENT));
  }
  return { sent: sentCount, removed, skipped, devices: deps.targets.length };
}

// ── Civic alerts: meetings, deadlines, comment periods, road closures ─────────

/** Headlines that report a road, street, lane or bridge closure, or a detour (English and Spanish). No AI. */
const CLOSURE = new RegExp([
  String.raw`\b(road|street|lane|bridge|highway|ramp|tunnel|avenue|route)s?\b[^.!?]{0,40}\b(closed|closure|closures|closing|shut)\b`,
  String.raw`\b(closed|closure|closures|closing|shut)\b[^.!?]{0,40}\b(road|street|lane|bridge|highway|ramp|tunnel|avenue|route)s?\b`,
  String.raw`\bcierres?\b[^.!?]{0,40}\b(carreteras?|calles?|v[ií]as?|carril(es)?|puentes?|autopistas?|expreso|avenidas?)\b`,
  String.raw`\b(carreteras?|calles?|v[ií]as?|carril(es)?|puentes?|autopistas?|expreso|avenidas?)\b[^.!?]{0,40}\bcerrad[oa]s?\b`,
  String.raw`\bcierres?\b[^.!?]{0,30}\b(PR|I|US|SR|VA|MD|ruta)[- ]?\d+`,
  String.raw`\b(detours?|desv[ií]os?)\b`,
].join("|"), "i");
export const mentionsClosure = (headline: string) => CLOSURE.test(headline);

export type ClosureStory = { id: string; title: string; source: string; url: string; publishedAt: Date };
export type CivicNotice = { id: string; topic: Exclude<PushTopic, "weather">; place: Jurisdiction; title: string; body: string; url: string };

const CALENDAR_HOURS = [8, 20] as const; // reminders only between 8 a.m. and 8 p.m. in the place
const CLOSURE_HOURS = [6, 22] as const;
const CLOSURE_WINDOW_MS = 3 * 60 * 60 * 1000;

function localNow(now: Date, timeZone: string) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" })
    .formatToParts(now).map(part => [part.type, part.value]));
  return { ymd: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) };
}
const daysUntil = (fromYmd: string, toYmd: string) => Math.round((Date.parse(`${toYmd}T00:00:00Z`) - Date.parse(`${fromYmd}T00:00:00Z`)) / 86_400_000);
const weekday = (ymd: string, lang: "en" | "es") => new Date(`${ymd}T00:00:00Z`).toLocaleDateString(lang === "es" ? "es-US" : "en-US", { weekday: "long", month: "short", day: "numeric", timeZone: "UTC" });
const clock = (iso: string, place: PublicPlace, lang: "en" | "es") => /T\d{2}:\d{2}/.test(iso)
  ? new Date(iso).toLocaleTimeString(lang === "es" ? "es-US" : "en-US", { hour: "numeric", minute: "2-digit", timeZone: place.timeZone, timeZoneName: "short" }) : null;
/** National dates repeat in every place's feed with a different feed id; the part after # is the event's own. */
const eventKey = (id: string) => id.split("#").pop() ?? id;

/** What's due for one place right now, from its public civic feed and recent closure headlines. */
export function civicNotices(input: {
  place: PublicPlace; items: CivicFeedItem[]; closures: ClosureStory[]; topics: PushTopic[]; language: string | null; now: Date;
}): CivicNotice[] {
  const { place, items, closures, topics, now } = input;
  const lang = input.language === "es" ? "es" : "en";
  const { ymd: today, hour } = localNow(now, place.timeZone);
  const section = (key: "meetings" | "comment-periods") => `${lang === "es" ? "/es" : ""}/${place.slug}/${key}`;
  const notices: CivicNotice[] = [];
  const calendarOpen = hour >= CALENDAR_HOURS[0] && hour < CALENDAR_HOURS[1];
  for (const item of calendarOpen ? items : []) {
    const stamp = item.kind === "comment_period" || item.kind === "deadline" ? item.deadline ?? item.startsAt : item.startsAt ?? item.deadline;
    if (!stamp || !item.title) continue;
    const days = daysUntil(today, stamp.slice(0, 10));
    if ((item.kind === "meeting" || item.kind === "hearing") && topics.includes("meetings") && days === 1) {
      const at = clock(stamp, place, lang);
      notices.push({ id: `meetings:${eventKey(item.id)}`, topic: "meetings", place: place.code, url: section("meetings"),
        title: lang === "es" ? `Mañana: ${item.title}` : `Tomorrow: ${item.title}`,
        body: [place.name[lang], at, item.location].filter(Boolean).join(" · ") });
    } else if (item.kind === "comment_period" && topics.includes("comment-periods") && days >= 0 && days <= 3) {
      notices.push({ id: `comment-periods:${eventKey(item.id)}`, topic: "comment-periods", place: place.code, url: section("comment-periods"),
        title: lang === "es" ? `Comentarios públicos hasta el ${weekday(stamp, lang)}` : `Public comment closes ${weekday(stamp, lang)}`,
        body: item.title.replace(/^Public comment closes:\s*/, "") });
    } else if (item.kind === "deadline" && topics.includes("deadlines") && days >= 0 && days <= 3) {
      notices.push({ id: `deadlines:${eventKey(item.id)}`, topic: "deadlines", place: place.code, url: "/calendar",
        title: lang === "es" ? `Fecha límite: ${weekday(stamp, lang)}` : `Due ${weekday(stamp, lang)}`, body: item.title });
    }
  }
  if (topics.includes("road-closures") && hour >= CLOSURE_HOURS[0] && hour < CLOSURE_HOURS[1]) {
    for (const story of closures) {
      if (now.getTime() - story.publishedAt.getTime() > CLOSURE_WINDOW_MS || !mentionsClosure(story.title)) continue;
      notices.push({ id: `road-closures:${story.id}`, topic: "road-closures", place: place.code, url: story.url, title: story.title, body: story.source });
    }
  }
  return notices;
}

const SUMMARY: Record<CivicNotice["topic"], (n: number, place: string, lang: "en" | "es") => string> = {
  meetings: (n, place, lang) => lang === "es" ? `${n} reuniones públicas mañana en ${place}` : `${n} public meetings tomorrow in ${place}`,
  "comment-periods": (n, place, lang) => lang === "es" ? `${n} periodos de comentarios cierran pronto en ${place}` : `${n} public comment periods close soon in ${place}`,
  deadlines: (n, place, lang) => lang === "es" ? `${n} fechas límite en los próximos días` : `${n} deadlines in the next few days`,
  "road-closures": (n, place, lang) => lang === "es" ? `${n} noticias de cierres de vías en ${place}` : `${n} road closure stories in ${place}`,
};

/** One device's notifications: each new notice, or one summary when a topic has more than two at once. */
export function groupNotices(notices: CivicNotice[], sent: string[], language: string | null) {
  const lang = language === "es" ? "es" : "en";
  const done = new Set(sent);
  const fresh = notices.filter((notice, i) => !done.has(notice.id) && notices.findIndex(other => other.id === notice.id) === i);
  const out: Array<{ ids: string[]; payload: string }> = [];
  const groups = new Map<string, CivicNotice[]>();
  for (const notice of fresh) groups.set(`${notice.topic}|${notice.place}`, [...(groups.get(`${notice.topic}|${notice.place}`) ?? []), notice]);
  for (const group of groups.values()) {
    if (group.length <= 2) {
      for (const notice of group) out.push({ ids: [notice.id], payload: JSON.stringify({ title: notice.title, body: notice.body, url: notice.url, tag: notice.id }) });
      continue;
    }
    const first = group[0];
    const place = PUBLIC_PLACES.find(p => p.code === first.place)?.name[lang] ?? "";
    const url = first.topic === "road-closures" ? "/" : first.url;
    out.push({ ids: group.map(n => n.id), payload: JSON.stringify({
      title: SUMMARY[first.topic](group.length, place, lang), body: group.slice(0, 3).map(n => n.body || n.title).join(" · "), url, tag: `${first.topic}:${first.place}`,
    }) });
  }
  return out;
}

/** The places a device follows: the ones the reader chose, or else the reader's own place. */
export function targetPlaces(target: PushTarget, ownPlace: (location: string | null) => Jurisdiction | null): PublicPlace[] {
  const codes = target.places?.length ? target.places : [ownPlace(target.location)].filter((code): code is Jurisdiction => !!code);
  return PUBLIC_PLACES.filter(place => codes.includes(place.code));
}

export async function sendCivicAlerts(deps: {
  targets: PushTarget[];
  ownPlace: (location: string | null) => Jurisdiction | null;
  feed: (place: PublicPlace) => Promise<CivicFeedItem[]>;
  closures: (place: PublicPlace) => Promise<ClosureStory[]>;
  send: (target: PushTarget, payload: string) => Promise<void>;
  saveSent: (endpoint: string, sent: string[]) => Promise<void>;
  remove: (endpoint: string) => Promise<void>;
  now?: Date;
}) {
  const now = deps.now ?? new Date();
  const feeds = new Map<string, Promise<CivicFeedItem[]>>();
  const stories = new Map<string, Promise<ClosureStory[]>>();
  let sentCount = 0, removed = 0;
  for (const target of deps.targets) {
    const topics = (target.topics ?? []).filter(topic => topic !== "weather");
    if (!topics.length) continue;
    const notices: CivicNotice[] = [];
    for (const place of targetPlaces(target, deps.ownPlace)) {
      if (!feeds.has(place.code)) feeds.set(place.code, deps.feed(place).catch(() => []));
      if (topics.includes("road-closures") && !stories.has(place.code)) stories.set(place.code, deps.closures(place).catch(() => []));
      notices.push(...civicNotices({ place, items: await feeds.get(place.code)!, closures: topics.includes("road-closures") ? await stories.get(place.code)! : [], topics, language: target.language, now }));
    }
    const delivered: string[] = [];
    let gone = false;
    for (const { ids, payload } of groupNotices(notices, target.sent, target.language)) {
      try {
        await deps.send(target, payload);
        delivered.push(...ids);
        sentCount++;
      } catch (error) {
        const status = (error as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) { gone = true; break; }
      }
    }
    if (gone) { await deps.remove(target.endpoint); removed++; continue; }
    if (delivered.length) {
      target.sent = [...target.sent, ...delivered].slice(-KEEP_SENT);
      await deps.saveSent(target.endpoint, target.sent);
    }
  }
  return { sent: sentCount, removed };
}

// ── Reminders set from feed cards ──────────────────────────────────────────────

export type DueReminder = { userId: string; itemId: string; title: string; body: string; url: string; language: string | null };

export function reminderPayload(reminder: DueReminder) {
  return JSON.stringify({
    title: `${reminder.language === "es" ? "Recordatorio" : "Reminder"}: ${reminder.title}`,
    body: reminder.body, url: reminder.url, tag: `reminder:${reminder.itemId}`,
  });
}

/** Sends each due reminder to the reader's devices with alerts on, then deletes it. */
export async function sendReminders(deps: {
  due: () => Promise<DueReminder[]>;
  devices: (userId: string) => Promise<PushTarget[]>;
  send: (target: PushTarget, payload: string) => Promise<void>;
  done: (reminder: DueReminder) => Promise<void>;
  remove: (endpoint: string) => Promise<void>;
}) {
  let sentCount = 0, removed = 0;
  for (const reminder of await deps.due()) {
    for (const target of await deps.devices(reminder.userId)) {
      try {
        await deps.send(target, reminderPayload(reminder));
        sentCount++;
      } catch (error) {
        const status = (error as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) { await deps.remove(target.endpoint); removed++; }
      }
    }
    await deps.done(reminder);
  }
  return { sent: sentCount, removed };
}
