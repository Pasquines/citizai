import type { Express } from "express";
import { sql } from "drizzle-orm";
import { z } from "zod";
import webpush from "web-push";
import { requireAuth } from "./middlewares/requireAuth";
import type { WeatherAlert } from "./weather-alerts";
import { toWeatherAlert } from "./weather-alerts";

// Browser push alerts (the open Web Push standard; no paid service). Readers turn them on
// per device in Settings. For now they carry severe and extreme warnings from the National
// Weather Service for the reader's place, sent by a scheduled job (scripts/send-push-alerts.ts).
// Off until the VAPID keys are set (VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY).

export const PUSH_SUBJECT = "mailto:context@pasquines.us";
const USER_AGENT = "Citizai (https://citiz.ai, context@pasquines.us)";
export const SEND_SEVERITIES = new Set(["Extreme", "Severe"]);
const KEEP_SENT = 50;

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
}

const subscriptionBody = z.object({
  endpoint: z.string().url().max(1000).refine(url => url.startsWith("https://"), "Push endpoints use https"),
  keys: z.object({ p256dh: z.string().min(1).max(200), auth: z.string().min(1).max(100) }),
});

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
      const { endpoint, keys } = parsed.data;
      await deps.db.execute(sql`INSERT INTO push_subscriptions (endpoint, user_id, p256dh, auth) VALUES (${endpoint}, ${req.dbUser!.id}, ${keys.p256dh}, ${keys.auth})
        ON CONFLICT (endpoint) DO UPDATE SET user_id = EXCLUDED.user_id, p256dh = EXCLUDED.p256dh, auth = EXCLUDED.auth`);
      await deps.db.execute(sql`UPDATE users SET push_notifications = true WHERE id = ${req.dbUser!.id}`);
      res.status(204).end();
    } catch (error) {
      console.error("Push subscribe error:", error);
      res.status(503).json({ error: "Couldn't turn on alerts right now." });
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

export type PushTarget = { endpoint: string; p256dh: string; auth: string; userId: string; location: string | null; language: string | null; sent: string[] };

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
