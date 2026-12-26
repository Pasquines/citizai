// Standalone scheduled push sender (GitHub Actions: .github/workflows/push-alerts.yml).
// NEVER import this entry point from the app. Logs counts only: no endpoints, people or places.
import { sql } from "drizzle-orm";
import webpush from "web-push";
import { db } from "../server/db";
import { alertsAtPoint, ensurePushTable, PUSH_SUBJECT, pushKeys, sendWeatherAlerts, type PushTarget } from "../server/push";
import { geocodePlace } from "../server/weather-now";

async function main() {
  const keys = pushKeys();
  if (!keys) {
    console.log("Push alerts aren't set up (no VAPID keys). Nothing to send.");
    return;
  }
  await ensurePushTable(db as any);
  const { rows } = await db.execute(sql`SELECT s.endpoint, s.p256dh, s.auth, s.sent_alert_ids, u.id AS user_id, u.location, u.language
    FROM push_subscriptions s JOIN users u ON u.id = s.user_id`);
  const targets: PushTarget[] = rows.map(row => ({
    endpoint: String(row.endpoint), p256dh: String(row.p256dh), auth: String(row.auth), userId: String(row.user_id),
    location: (row.location as string | null) ?? null, language: (row.language as string | null) ?? null,
    sent: Array.isArray(row.sent_alert_ids) ? (row.sent_alert_ids as string[]) : [],
  }));
  const result = await sendWeatherAlerts({
    targets,
    locate: location => geocodePlace(location),
    alerts: (lat, lon) => alertsAtPoint(lat, lon),
    send: async (target, payload) => {
      await webpush.sendNotification({ endpoint: target.endpoint, keys: { p256dh: target.p256dh, auth: target.auth } }, payload,
        { vapidDetails: { subject: PUSH_SUBJECT, ...keys }, TTL: 3600, urgency: "high" });
    },
    saveSent: async (endpoint, sent) => { await db.execute(sql`UPDATE push_subscriptions SET sent_alert_ids = ${JSON.stringify(sent)}::jsonb WHERE endpoint = ${endpoint}`); },
    remove: async endpoint => { await db.execute(sql`DELETE FROM push_subscriptions WHERE endpoint = ${endpoint}`); },
  });
  console.log(`Push alerts: ${result.sent} sent to ${result.devices} devices; ${result.removed} expired subscriptions removed; ${result.skipped} without a usable place.`);
}

main().then(() => process.exit(0)).catch(error => {
  console.error("Push alerts failed:", error instanceof Error ? error.message : error);
  process.exit(1);
});
