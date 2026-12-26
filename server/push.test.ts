// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import express from "express";
import { alertPayload, alertsToSend, pushKeys, registerPushRoutes, sendWeatherAlerts, type PushTarget } from "./push";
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
});
