// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import express from "express";
import { alertPayload, alertsToSend, civicNotices, groupNotices, mentionsClosure, pushKeys, registerPushRoutes, reminderPayload, sendCivicAlerts, sendReminders, sendWeatherAlerts, targetPlaces, type PushTarget } from "./push";
import type { CivicFeedItem } from "./civic-feed";
import { PUBLIC_PLACES } from "@shared/places";
import { locationJurisdiction } from "@shared/legislation";
import type { WeatherAlert } from "./weather-alerts";

vi.mock("./middlewares/requireAuth", () => ({
  requireAuth: (req: any, _res: any, next: any) => { req.dbUser = { id: "u1", language: "en" }; next(); },
}));

const alert = (id: string, severity: string, event = "Flash Flood Warning"): WeatherAlert => ({
  id, event, headline: `${event} issued for Guam`, severity, urgency: "Immediate", areaDesc: "Guam", effective: null, expires: null, instruction: null, sender: "NWS Guam",
});
const target = (over: Partial<PushTarget> = {}): PushTarget => ({ endpoint: "https://push.example/1", p256dh: "k", auth: "a", userId: "u1", location: "Dededo, Guam", language: "en", sent: [], ...over });

describe("push alerts", () => {
  it("are off without both keys", () => {
    expect(pushKeys({})).toBeNull();
    expect(pushKeys({ VAPID_PUBLIC_KEY: "p" })).toBeNull();
    expect(pushKeys({ VAPID_PUBLIC_KEY: " p ", VAPID_PRIVATE_KEY: "s" })).toEqual({ publicKey: "p", privateKey: "s" });
  });
  it("send only severe and extreme warnings not sent before", () => {
    const alerts = [alert("a", "Extreme"), alert("b", "Severe"), alert("c", "Moderate"), alert("d", "Minor")];
    expect(alertsToSend(alerts, ["b"]).map(a => a.id)).toEqual(["a"]);
    expect(JSON.parse(alertPayload(alerts[0]))).toMatchObject({ title: "Flash Flood Warning", body: "Flash Flood Warning issued for Guam", tag: "a", url: "/" });
  });
  it("look up each place once, remember what was sent, and drop expired subscriptions", async () => {
    const locate = vi.fn(async () => ({ lat: 13.5, lon: 144.8 }));
    const alerts = vi.fn(async () => [alert("a", "Severe")]);
    const send = vi.fn(async (t: PushTarget) => { if (t.endpoint.endsWith("gone")) throw Object.assign(new Error("gone"), { statusCode: 410 }); });
    const saveSent = vi.fn(async () => {}), remove = vi.fn(async () => {});
    const result = await sendWeatherAlerts({
      targets: [target(), target({ endpoint: "https://push.example/2", sent: ["a"] }), target({ endpoint: "https://push.example/gone" }), target({ endpoint: "https://push.example/3", location: null })],
      locate, alerts, send, saveSent, remove,
    });
    expect(locate).toHaveBeenCalledTimes(1);
    expect(alerts).toHaveBeenCalledTimes(1);
    expect(saveSent).toHaveBeenCalledWith("https://push.example/1", ["a"]);
    expect(remove).toHaveBeenCalledWith("https://push.example/gone");
    expect(result).toEqual({ sent: 1, removed: 1, skipped: 1, devices: 4 });
  });
  it("serve the public key, and save, test and remove a device", async () => {
    const queries: string[] = [];
    const db = { execute: vi.fn(async (q: any) => { const text = q.queryChunks?.map((c: any) => c.value?.join?.("") ?? "?").join("") ?? String(q); queries.push(text); return { rows: /SELECT endpoint/.test(text) ? [{ endpoint: "https://push.example/1", p256dh: "k", auth: "a" }] : [] }; }) };
    const send = vi.fn(async () => ({}) as any);
    const app = express(); app.use(express.json());
    registerPushRoutes(app, { db, send, env: { VAPID_PUBLIC_KEY: "pub", VAPID_PRIVATE_KEY: "priv" } });
    const server = app.listen(0);
    const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
    const post = (path: string, body: unknown) => fetch(`${base}${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    try {
      expect(await (await fetch(`${base}/api/push/key`)).json()).toEqual({ publicKey: "pub" });
      expect((await post("/api/push/subscribe", { endpoint: "http://insecure.example", keys: { p256dh: "k", auth: "a" } })).status).toBe(400);
      expect((await post("/api/push/subscribe", { endpoint: "https://push.example/1", keys: { p256dh: "k", auth: "a" } })).status).toBe(204);
      expect(queries.some(q => /INSERT INTO push_subscriptions/.test(q))).toBe(true);
      expect((await post("/api/push/test", {})).status).toBe(204);
      expect(send).toHaveBeenCalledTimes(1);
      expect((await post("/api/push/unsubscribe", { endpoint: "https://push.example/1" })).status).toBe(204);
      expect(queries.some(q => /DELETE FROM push_subscriptions/.test(q))).toBe(true);
    } finally {
      server.close();
    }
  });
  it("say push isn't set up when there are no keys", async () => {
    const app = express(); app.use(express.json());
    registerPushRoutes(app, { db: { execute: vi.fn() }, env: {} });
    const server = app.listen(0);
    try {
      const res = await fetch(`http://127.0.0.1:${(server.address() as { port: number }).port}/api/push/key`);
      expect(res.status).toBe(404);
    } finally {
      server.close();
    }
  });

  it("save topics and places for a device, and only the reader's own", async () => {
    const calls: Array<{ text: string; params: unknown[] }> = [];
    const db = { execute: vi.fn(async (q: any) => {
      const text = q.queryChunks?.map((c: any) => c.value?.join?.("") ?? "?").join("") ?? String(q);
      const params = q.queryChunks?.filter((c: any) => !c.value).map((c: any) => c) ?? [];
      calls.push({ text, params });
      if (/SELECT topics, places/.test(text)) return { rows: [{ topics: ["meetings"], places: ["dc"] }] };
      if (/RETURNING endpoint/.test(text)) return { rows: [{ endpoint: "https://push.example/1" }] };
      return { rows: [] };
    }) };
    const app = express(); app.use(express.json());
    registerPushRoutes(app, { db, env: { VAPID_PUBLIC_KEY: "pub", VAPID_PRIVATE_KEY: "priv" } });
    const server = app.listen(0);
    const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
    const send = (method: string, path: string, body: unknown) => fetch(`${base}${path}`, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    try {
      expect((await send("POST", "/api/push/subscribe", { endpoint: "https://push.example/1", keys: { p256dh: "k", auth: "a" }, topics: ["meetings", "flood"], places: [] })).status).toBe(400);
      expect((await send("POST", "/api/push/subscribe", { endpoint: "https://push.example/1", keys: { p256dh: "k", auth: "a" }, topics: ["meetings", "meetings"], places: ["dc"] })).status).toBe(204);
      const insert = calls.find(c => /INSERT INTO push_subscriptions/.test(c.text))!;
      expect(insert.params).toEqual(expect.arrayContaining(['["meetings"]', '["dc"]']));
      expect(await (await fetch(`${base}/api/push/preferences?endpoint=https%3A%2F%2Fpush.example%2F1`)).json()).toEqual({ topics: ["meetings"], places: ["dc"] });
      expect((await send("PUT", "/api/push/preferences", { endpoint: "https://push.example/1", topics: [], places: ["xx"] })).status).toBe(400);
      expect((await send("PUT", "/api/push/preferences", { endpoint: "https://push.example/1", topics: ["road-closures"], places: ["pr"] })).status).toBe(204);
      expect(calls.find(c => /UPDATE push_subscriptions SET topics/.test(c.text))!.text).toMatch(/user_id = \?/);
    } finally {
      server.close();
    }
  });

  it("spot road closure headlines in English and Spanish, without AI", () => {
    expect(mentionsClosure("Lane closures on I-66 this weekend")).toBe(true);
    expect(mentionsClosure("DDOT: 14th Street bridge closed overnight")).toBe(true);
    expect(mentionsClosure("Cierre de la PR-52 por obras")).toBe(true);
    expect(mentionsClosure("Calle Loíza cerrada desde el lunes")).toBe(true);
    expect(mentionsClosure("Desvíos en Hato Rey")).toBe(true);
    expect(mentionsClosure("Council closes budget hearings")).toBe(false);
    expect(mentionsClosure("Store closing on Main")).toBe(false);
  });
});

describe("civic push alerts", () => {
  const dc = PUBLIC_PLACES.find(p => p.code === "dc")!;
  const item = (over: Partial<CivicFeedItem>): CivicFeedItem => ({ id: "https://citiz.ai/feeds/calendar/dc#a1", title: "Board meeting", url: null, summary: null, kind: "meeting",
    startsAt: null, endsAt: null, deadline: null, location: null, officialUrl: null, agency: null, ...over });
  // 3 p.m. in Washington on Wed, Dec. 30, 2026.
  const now = new Date("2026-12-30T20:00:00Z");

  it("pick meetings the day before, comment periods and deadlines in the three days before, only for chosen topics", () => {
    const items = [
      item({ id: "x#m1", title: "Zoning hearing", startsAt: "2026-12-31T09:30:00-05:00", location: "441 4th St NW" }),
      item({ id: "x#m2", title: "Later meeting", startsAt: "2027-01-02" }),
      item({ id: "x#c1", kind: "comment_period", title: "Public comment closes: Bus lanes", deadline: "2027-01-02" }),
      item({ id: "x#c2", kind: "comment_period", title: "Far off", deadline: "2027-01-20" }),
      item({ id: "x#d1", kind: "deadline", title: "Tax filing deadline", startsAt: "2026-12-30" }),
    ];
    const all = civicNotices({ place: dc, items, closures: [], topics: ["meetings", "comment-periods", "deadlines"], language: "en", now });
    expect(all.map(n => n.id)).toEqual(["meetings:m1", "comment-periods:c1", "deadlines:d1"]);
    expect(all[0]).toMatchObject({ title: "Tomorrow: Zoning hearing", body: "Washington, DC · 9:30 AM EST · 441 4th St NW", url: "/dc/meetings" });
    expect(all[1]).toMatchObject({ title: "Public comment closes Saturday, Jan 2", body: "Bus lanes", url: "/dc/comment-periods" });
    expect(civicNotices({ place: dc, items, closures: [], topics: ["deadlines"], language: "es", now }).map(n => n.title)).toEqual(["Fecha límite: miércoles, 30 de dic"]);
    expect(civicNotices({ place: dc, items, closures: [], topics: [], language: "en", now })).toEqual([]);
  });

  it("wait for daytime in the place before sending reminders", () => {
    const items = [item({ id: "x#m1", startsAt: "2026-12-31" })];
    const lateNight = new Date("2026-12-31T04:00:00Z"); // 11 p.m. Dec. 30 in Washington
    expect(civicNotices({ place: dc, items, closures: [], topics: ["meetings"], language: "en", now: lateNight })).toEqual([]);
  });

  it("send recent closure stories and group more than two of a kind", () => {
    const closures = [1, 2, 3].map(n => ({ id: `s${n}`, title: `Lane closures on route ${n}`, source: "DDOT", url: `https://ddot.dc.gov/${n}`, publishedAt: new Date(now.getTime() - n * 60_000) }));
    const old = { id: "s9", title: "Road closed", source: "DDOT", url: "https://ddot.dc.gov/9", publishedAt: new Date(now.getTime() - 5 * 3_600_000) };
    const notices = civicNotices({ place: dc, items: [], closures: [...closures, old], topics: ["road-closures"], language: "en", now });
    expect(notices).toHaveLength(3);
    const grouped = groupNotices(notices, [], "en");
    expect(grouped).toHaveLength(1);
    expect(JSON.parse(grouped[0].payload)).toMatchObject({ title: "3 road closure stories in Washington, DC", url: "/" });
    expect(grouped[0].ids).toEqual(["road-closures:s1", "road-closures:s2", "road-closures:s3"]);
    expect(groupNotices(notices, ["road-closures:s1"], "en").map(g => JSON.parse(g.payload).url)).toEqual(["https://ddot.dc.gov/2", "https://ddot.dc.gov/3"]);
  });

  it("follow chosen places, or the reader's own, and skip devices without civic topics", async () => {
    const own = (location: string | null) => locationJurisdiction(location);
    expect(targetPlaces(target({ places: ["pr", "gu"] }), own).map(p => p.code)).toEqual(["pr", "gu"]);
    expect(targetPlaces(target({ places: [] }), own).map(p => p.code)).toEqual(["gu"]);
    const feed = vi.fn(async () => [item({ id: "x#m1", startsAt: "2026-12-31" })]);
    const sent: string[] = [];
    const result = await sendCivicAlerts({
      targets: [target({ topics: ["weather"] }), target({ endpoint: "https://push.example/2", topics: ["meetings"], places: ["dc"] }), target({ endpoint: "https://push.example/3", topics: ["meetings"], places: ["dc"], sent: ["meetings:m1"] })],
      ownPlace: own, feed, closures: async () => [], now,
      send: async (_t, payload) => { sent.push(JSON.parse(payload).title); },
      saveSent: async () => {}, remove: async () => {},
    });
    expect(feed).toHaveBeenCalledTimes(1);
    expect(sent).toEqual(["Tomorrow: Board meeting"]);
    expect(result).toEqual({ sent: 1, removed: 0 });
  });
});

describe("reminders from feed cards", () => {
  const queryText = (q: any) => q.queryChunks?.map((c: any) => c.value?.join?.("") ?? "?").join("") ?? String(q);
  const serve = async (devices: boolean) => {
    const queries: string[] = [];
    const db = { execute: vi.fn(async (q: any) => {
      const text = queryText(q); queries.push(text);
      if (/SELECT 1 FROM push_subscriptions/.test(text)) return { rows: devices ? [{ "?column?": 1 }] : [] };
      if (/count\(\*\)/.test(text)) return { rows: [{ n: 0 }] };
      if (/SELECT item_id, send_at/.test(text)) return { rows: [{ item_id: "opendc-a", send_at: "2027-01-06T12:00:00Z" }] };
      return { rows: [] };
    }) };
    const app = express(); app.use(express.json());
    registerPushRoutes(app, { db, send: vi.fn(async () => ({}) as any), env: { VAPID_PUBLIC_KEY: "pub", VAPID_PRIVATE_KEY: "priv" } });
    const server = app.listen(0);
    const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
    return { queries, server, base };
  };
  const later = new Date(Date.now() + 86_400_000).toISOString();
  const valid = { itemId: "opendc-a", title: "Monthly Working Session", body: "Wed, Jan 6 · Livestream", url: "/dc/meetings/opendc-a", sendAt: later };

  it("are saved one per item, for readers with alerts on, at times still ahead", async () => {
    const { queries, server, base } = await serve(true);
    const post = (body: unknown) => fetch(`${base}/api/push/reminders`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    try {
      expect((await post(valid)).status).toBe(204);
      expect(queries.some(q => /INSERT INTO push_reminders/.test(q) && /ON CONFLICT \(user_id, item_id\)/.test(q))).toBe(true);
      expect((await post({ ...valid, sendAt: new Date(Date.now() - 60_000).toISOString() })).status).toBe(400);
      expect((await post({ ...valid, url: "//evil.example/x" })).status).toBe(400);
      expect((await post({ ...valid, url: "javascript:alert(1)" })).status).toBe(400);
      expect((await post({ ...valid, url: "https://www.federalregister.gov/d/2026-1" })).status).toBe(204);
      expect((await post({ ...valid, itemId: "a b" })).status).toBe(400);
      expect(await (await fetch(`${base}/api/push/reminders`)).json()).toEqual([{ itemId: "opendc-a", sendAt: "2027-01-06T12:00:00.000Z" }]);
      expect((await fetch(`${base}/api/push/reminders/opendc-a`, { method: "DELETE" })).status).toBe(204);
      expect(queries.some(q => /DELETE FROM push_reminders/.test(q))).toBe(true);
    } finally {
      server.close();
    }
  });

  it("need alerts on for a device first", async () => {
    const { server, base } = await serve(false);
    try {
      const res = await fetch(`${base}/api/push/reminders`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(valid) });
      expect(res.status).toBe(409);
    } finally {
      server.close();
    }
  });

  it("go to each of the reader's devices once, in their language, then are deleted", async () => {
    const reminder = { userId: "u1", itemId: "opendc-a", title: "Monthly Working Session", body: "Wed, Jan 6", url: "/dc/meetings/opendc-a", language: "es" };
    expect(JSON.parse(reminderPayload(reminder))).toEqual({ title: "Recordatorio: Monthly Working Session", body: "Wed, Jan 6", url: "/dc/meetings/opendc-a", tag: "reminder:opendc-a" });
    const sent: string[] = [], done: string[] = [], removed: string[] = [];
    const result = await sendReminders({
      due: async () => [reminder, { ...reminder, userId: "u2", itemId: "fr-1", language: "en" }],
      devices: async userId => userId === "u1" ? [target(), target({ endpoint: "https://push.example/gone" })] : [],
      send: async (t, payload) => { if (t.endpoint.endsWith("gone")) throw Object.assign(new Error("gone"), { statusCode: 410 }); sent.push(`${t.endpoint} ${JSON.parse(payload).title}`); },
      done: async r => { done.push(r.itemId); },
      remove: async endpoint => { removed.push(endpoint); },
    });
    expect(sent).toEqual(["https://push.example/1 Recordatorio: Monthly Working Session"]);
    expect(removed).toEqual(["https://push.example/gone"]);
    expect(done).toEqual(["opendc-a", "fr-1"]);
    expect(result).toEqual({ sent: 1, removed: 1 });
  });
});
