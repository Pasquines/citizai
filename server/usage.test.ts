// @vitest-environment node
import { describe, expect, it } from "vitest";
import express from "express";
import { clearRealtime, countUsage, isAdminEmail, realtimeSummary, recordRealtime, usageEvent } from "./usage";

describe("usage", () => {
  it("names features without ids or content", () => {
    expect(usageEvent("POST", "/api/articles/abc-123/analyze-impact")).toBe("How does this impact me (AI)");
    expect(usageEvent("GET", "/api/weather/alerts/pr")).toBe("Weather alerts");
    expect(usageEvent("POST", "/api/user/u1/positions")).toBe("Position saved");
    expect(usageEvent("GET", "/api/user/preferences/u1")).toBeNull();
    expect(usageEvent("GET", "/api/articles/abc-123/analyze-impact")).toBeNull();
  });

  it("counts public pages, open feeds and each Explore tool, by feature only", () => {
    expect(usageEvent("GET", "/guam")).toBe("Public place page viewed (English)");
    expect(usageEvent("GET", "/es/dc/meetings/opendc-1")).toBe("Public place page viewed (Spanish)");
    expect(usageEvent("GET", "/places")).toBe("Public place page viewed (English)");
    expect(usageEvent("GET", "/about")).toBeNull();
    expect(usageEvent("GET", "/guam/meetings/a/b")).toBeNull();
    expect(usageEvent("GET", "/feeds/calendar/guam.ics")).toBe("Calendar feed (.ics) requested");
    expect(usageEvent("GET", "/feeds/news/puerto-rico.xml")).toBe("News RSS feed requested");
    expect(usageEvent("POST", "/api/civic/air-quality")).toBe("Explore: air-quality");
    expect(usageEvent("POST", "/api/civic/writing-help")).toBe("Drafting help (AI)");
    expect(usageEvent("GET", "/api/civic/air-quality")).toBeNull();
    expect(usageEvent("POST", "/api/push/subscribe")).toBe("Push alerts turned on");
  });

  it("adds public page views to the daily totals but not to the live view", async () => {
    clearRealtime();
    const app = express();
    app.use(countUsage);
    app.get("/guam", (_req, res) => res.send("ok"));
    app.get("/api/weather/now", (_req, res) => res.json({}));
    const server = app.listen(0);
    try {
      const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
      await fetch(`${base}/guam`);
      await fetch(`${base}/api/weather/now`);
      await new Promise(resolve => setTimeout(resolve, 20));
      expect(realtimeSummary().byEvent).toEqual([{ event: "Weather", count: 1 }]);
    } finally {
      server.close();
    }
  });

  it("lets in only the listed addresses, or Pasquines addresses by default", () => {
    expect(isAdminEmail("Context@Pasquines.us", "")).toBe(true);
    expect(isAdminEmail("someone@gmail.com", "")).toBe(false);
    expect(isAdminEmail("pasquines.us@gmail.com", "pasquines.us@gmail.com, wvelez@pasquines.us")).toBe(true);
    expect(isAdminEmail("other@pasquines.us", "pasquines.us@gmail.com")).toBe(true);
    expect(isAdminEmail("someone@gmail.com", "pasquines.us@gmail.com")).toBe(false);
    expect(isAdminEmail("x@notpasquines.us.evil.com", "")).toBe(false);
  });

  it("counts readers active in the last 30 minutes, never who they are", () => {
    clearRealtime();
    const t0 = Date.UTC(2026, 11, 2, 20, 0, 0);
    recordRealtime(t0 - 40 * 60_000, "Feed loaded", "old-reader", "Guam");
    recordRealtime(t0 - 5 * 60_000, "Feed loaded", "reader-a", "Puerto Rico");
    recordRealtime(t0 - 4 * 60_000, null, "reader-a", null);
    recordRealtime(t0 - 60_000, "Bill search", "reader-b", "Maryland");
    recordRealtime(t0, "Weather", null, null);
    const now = realtimeSummary(t0);
    expect(now.activeReaders).toBe(2);
    expect(now.minutes).toHaveLength(30);
    expect(now.minutes.at(-2)).toMatchObject({ readers: 1, actions: 1 });
    expect(now.byPlace).toEqual({ "Puerto Rico": 1, Maryland: 1 });
    expect(now.byEvent[0]).toEqual({ event: "Feed loaded", count: 1 });
    expect(now.latest.map(item => item.event)).toEqual(["Weather", "Bill search", "Feed loaded"]);
    expect(JSON.stringify(now)).not.toMatch(/reader-a|reader-b/);
  });
});
