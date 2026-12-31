// Standalone scheduled push sender (GitHub Actions: .github/workflows/push-alerts.yml).
// NEVER import this entry point from the app. Logs counts only: no endpoints, people or places.
import { sql } from "drizzle-orm";
import webpush from "web-push";
import { db } from "../server/db";
import { alertsAtPoint, ensurePushTable, PUSH_SUBJECT, pushKeys, sendCivicAlerts, sendReminders, sendWeatherAlerts, wantsTopic, type ClosureStory, type DueReminder, type PushTarget, type PushTopic } from "../server/push";
import { geocodePlace } from "../server/weather-now";
import { parseCivicFeed } from "../server/civic-feed";
import { CALENDAR_PLACES } from "../server/calendar-output";
import { loadSourcesCatalog } from "../server/news-refresh";
import { locationJurisdiction, type Jurisdiction } from "../shared/legislation";
import { placeForSheetName } from "../shared/places";

// Meetings, deadlines and comment periods come from Citizai's public civic feeds, the same dates the app and
// the public pages show (including the official calendars the app reads in the background).
const SITE = process.env.CITIZAI_SITE_URL || "https://citiz.ai";

async function main() {
  const keys = pushKeys();
  if (!keys) {
    console.log("Push alerts aren't set up (no VAPID keys). Nothing to send.");
    return;
  }
  await ensurePushTable(db as any);
  const { rows } = await db.execute(sql`SELECT s.endpoint, s.p256dh, s.auth, s.sent_alert_ids, s.topics, s.places, u.id AS user_id, u.location, u.language
    FROM push_subscriptions s JOIN users u ON u.id = s.user_id`);
  const targets: PushTarget[] = rows.map(row => ({
    endpoint: String(row.endpoint), p256dh: String(row.p256dh), auth: String(row.auth), userId: String(row.user_id),
    location: (row.location as string | null) ?? null, language: (row.language as string | null) ?? null,
    sent: Array.isArray(row.sent_alert_ids) ? (row.sent_alert_ids as string[]) : [],
    topics: Array.isArray(row.topics) ? (row.topics as PushTopic[]) : ["weather"],
    places: Array.isArray(row.places) ? (row.places as Jurisdiction[]) : [],
  }));
  const send = async (target: PushTarget, payload: string, urgent = false) => {
    await webpush.sendNotification({ endpoint: target.endpoint, keys: { p256dh: target.p256dh, auth: target.auth } }, payload,
      { vapidDetails: { subject: PUSH_SUBJECT, ...keys }, TTL: urgent ? 3600 : 12 * 3600, urgency: urgent ? "high" : "normal" });
  };
  const saveSent = async (endpoint: string, sent: string[]) => {
    const target = targets.find(t => t.endpoint === endpoint);
    if (target) target.sent = sent;
    await db.execute(sql`UPDATE push_subscriptions SET sent_alert_ids = ${JSON.stringify(sent)}::jsonb WHERE endpoint = ${endpoint}`);
  };
  const removed = new Set<string>();
  const remove = async (endpoint: string) => { removed.add(endpoint); await db.execute(sql`DELETE FROM push_subscriptions WHERE endpoint = ${endpoint}`); };

  const weather = await sendWeatherAlerts({
    targets: targets.filter(t => wantsTopic(t, "weather")),
    locate: location => geocodePlace(location),
    alerts: (lat, lon) => alertsAtPoint(lat, lon),
    send: (target, payload) => send(target, payload, true),
    saveSent, remove,
  });

  // Road closures: stories from the last few hours, from the newsrooms and agencies Citizai follows for each place.
  let closureStories: Promise<Array<ClosureStory & { place: Jurisdiction | null }>> | null = null;
  const loadClosures = async () => {
    const sources = await loadSourcesCatalog();
    const placeOf = new Map(sources.map(s => [s.name.trim().toLowerCase(), placeForSheetName(s.jurisdiction)]));
    const recent = await db.execute(sql`SELECT id, title, source, url, published_at FROM articles
      WHERE custom_feed_url IS NULL AND published_at > now() - interval '3 hours'`);
    return recent.rows.map(row => ({
      id: String(row.id), title: String(row.title), source: String(row.source), url: String(row.url),
      publishedAt: new Date(row.published_at as string), place: placeOf.get(String(row.source).trim().toLowerCase()) ?? null,
    }));
  };

  const civic = await sendCivicAlerts({
    targets: targets.filter(t => !removed.has(t.endpoint)),
    ownPlace: location => locationJurisdiction(location),
    feed: async place => {
      const slug = CALENDAR_PLACES.find(p => p.code === place.code)?.slug;
      if (!slug) return [];
      const response = await fetch(`${SITE}/feeds/calendar/${slug}.json`, { headers: { "User-Agent": "Citizai push alerts (+https://citiz.ai)" }, signal: AbortSignal.timeout(15_000) });
      if (!response.ok) throw new Error(`civic feed ${response.status}`);
      return parseCivicFeed(await response.text()).items;
    },
    closures: async place => (await (closureStories ??= loadClosures())).filter(story => story.place === place.code),
    send: (target, payload) => send(target, payload),
    saveSent, remove,
  });

  // Reminders readers set from feed cards: sent once, then deleted. Ones more than a day late are dropped unsent.
  await db.execute(sql`DELETE FROM push_reminders WHERE send_at < now() - interval '1 day'`);
  const reminders = await sendReminders({
    due: async () => (await db.execute(sql`SELECT r.user_id, r.item_id, r.title, r.body, r.url, u.language
      FROM push_reminders r JOIN users u ON u.id = r.user_id WHERE r.send_at <= now()`)).rows.map((row): DueReminder => ({
      userId: String(row.user_id), itemId: String(row.item_id), title: String(row.title), body: String(row.body ?? ""), url: String(row.url),
      language: (row.language as string | null) ?? null,
    })),
    devices: async userId => targets.filter(t => t.userId === userId && !removed.has(t.endpoint)),
    send: (target, payload) => send(target, payload, true),
    done: async reminder => { await db.execute(sql`DELETE FROM push_reminders WHERE user_id = ${reminder.userId} AND item_id = ${reminder.itemId}`); },
    remove,
  });

  console.log(`Push alerts: ${weather.sent} weather, ${civic.sent} civic and ${reminders.sent} reminder notifications to ${targets.length} devices; ${weather.removed + civic.removed + reminders.removed} expired subscriptions removed; ${weather.skipped} without a usable place for weather.`);
}

main().then(() => process.exit(0)).catch(error => {
  console.error("Push alerts failed:", error instanceof Error ? error.message : error);
  process.exit(1);
});
