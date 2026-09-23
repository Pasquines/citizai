// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import express from "express";
import type { Server } from "node:http";

const generateContent = vi.hoisted(() => vi.fn());
vi.mock("@google/genai", () => ({
  GoogleGenAI: class {
    models = { generateContent };
  },
}));
vi.mock("./middlewares/requireAuth", () => ({
  requireAuth: (req: any, _res: any, next: any) => {
    req.dbUser = { id: "test-user" };
    next();
  },
  requireOwnedUser: (_req: any, _res: any, next: any) => next(),
}));

import { registerRoutes } from "./routes";
import { cache } from "./cache";
import { storage } from "./storage";

let listener: Server;
let base: string;
const post = async (path: string, body: object) => {
  const response = await fetch(base + path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() };
};

beforeAll(async () => {
  const app = express();
  app.use(express.json());
  await registerRoutes(app);
  listener = await new Promise<Server>(resolve => {
    const server = app.listen(0, "127.0.0.1", () => resolve(server));
  });
  const address = listener.address();
  if (!address || typeof address === "string") throw new Error("No test port");
  base = `http://127.0.0.1:${address.port}`;
});

afterAll(async () => {
  await new Promise<void>((resolve, reject) => listener.close(err => err ? reject(err) : resolve()));
  cache.clear();
  vi.restoreAllMocks();
});

beforeEach(() => {
  cache.clear();
  generateContent.mockReset();
});

describe("AI response safety at the HTTP boundary", () => {
  it.each([
    {
      path: "/api/civic/daily-briefing", invalid: { headline: "News", civicTip: "Call today" },
      valid: { headline: "News", points: ["A local meeting is scheduled"], civicTip: "Call today" },
    },
    {
      path: "/api/civic/voting-guide", invalid: { registrationUrl: "https://example.org" },
      valid: {
        registrationUrl: "https://example.org", registrationDeadlineNote: "Next month",
        checkRegistrationUrl: "https://example.org", votingMethods: [{ method: "In person", available: true, howTo: "Go to a polling place" }],
        idRequirements: "Bring ID", pollingPlaceFinder: "https://example.org",
        earlyVotingNote: "Available", absenteeNote: "Apply online", language211: false,
        accessibilityNote: "Accessible",
      },
    },
    {
      path: "/api/civic/water-quality", invalid: { overallRating: "good", provider: "City utility" },
      valid: {
        overallRating: "good", provider: "City utility", source: "Reservoir", lastTested: "2026",
        contaminants: [{ name: "Lead", level: "Low", safe: true, notes: "Tested" }],
        violations: [], tips: ["Read the utility report"],
      },
    },
    {
      path: "/api/civic/water-utility", invalid: { utilityName: "City utility", currentAlerts: [], conservationTips: ["Fix leaks"] },
      valid: {
        utilityName: "City utility", serviceArea: "Austin", phone: "555-0100",
        websiteUrl: "https://example.org", avgMonthlyBill: "$40", waterSource: "Reservoir",
        qualityRating: "Good", currentAlerts: [], conservationTips: ["Fix leaks"],
        assistancePrograms: [{ name: "City help", description: "Bill assistance" }],
      },
    },
    {
      path: "/api/civic/veteran-services", invalid: { benefits: [], localResources: [{ name: "Office" }] },
      valid: {
        benefits: [{ name: "Health", type: "healthcare", description: "VA care", eligibility: "Veterans", howToApply: "Contact VA" }],
        localResources: [{ name: "Office", services: ["Counseling"] }],
      },
    },
    {
      path: "/api/civic/upcoming-deadlines", invalid: { deadlines: [{ name: "Register" }] },
      valid: { deadlines: [{ name: "Register", date: "October 1, 2026", category: "voting", description: "Register to vote" }] },
    },
    {
      path: "/api/civic/fact-check", invalid: { verdict: "TRUE", explanation: "Correct" },
      valid: { verdict: "TRUE", explanation: "Correct based on official records.", sources: ["Official record"] },
    },
  ])("rejects incomplete $path JSON, evicts it, and accepts a regenerated response", async ({ path, invalid, valid }) => {
    if (path === "/api/civic/daily-briefing") {
      vi.spyOn(storage, "getUser").mockResolvedValue({ id: "test-user", location: "Austin, Texas" } as any);
    }
    generateContent.mockResolvedValueOnce({ text: JSON.stringify(invalid) })
      .mockResolvedValueOnce({ text: JSON.stringify(valid) });
    const request = { location: "Austin, Texas", claim: "A civic claim" };
    const first = await post(path, request);
    expect(first.status).toBe(502);
    expect(first.body.code).toBe("AI_INVALID_RESPONSE");
    const second = await post(path, request);
    expect(second.status).toBe(200);
    expect(generateContent).toHaveBeenCalledTimes(2);
    vi.restoreAllMocks();
  });

  it("rejects an election item missing its title, then regenerates a complete election", async () => {
    generateContent.mockResolvedValueOnce({ text: '[{"date":"October 1, 2026","type":"General"}]' })
      .mockResolvedValueOnce({ text: '[{"title":"General Election","date":"October 1, 2026","type":"General"}]' });
    const first = await post("/api/elections/upcoming", { location: "Austin, Texas" });
    expect(first).toMatchObject({ status: 502, body: { code: "AI_INVALID_RESPONSE" } });
    const second = await post("/api/elections/upcoming", { location: "Austin, Texas" });
    expect(second).toMatchObject({ status: 200, body: { elections: [{ title: "General Election" }] } });
    expect(generateContent).toHaveBeenCalledTimes(2);
  });

  it("rejects an incomplete bill item instead of caching a broken search result", async () => {
    generateContent.mockResolvedValueOnce({ text: '{"bills":[{"title":"Missing fields"}]}' })
      .mockResolvedValueOnce({ text: '{"bills":[{"billNumber":"H.R. 1","title":"Housing","status":"Introduced","summary":"Housing bill","url":"https://example.org"}]}' });
    const request = { query: "housing" };
    expect(await post("/api/bills/search", request)).toMatchObject({ status: 502, body: { code: "AI_INVALID_RESPONSE" } });
    expect(await post("/api/bills/search", request)).toMatchObject({ status: 200, body: { bills: [{ title: "Housing" }] } });
    expect(generateContent).toHaveBeenCalledTimes(2);
  });

  it("rejects empty Gemini text with an explicit AI error", async () => {
    generateContent.mockResolvedValue({ text: "   " });
    const result = await post("/api/civic/district-info", { location: "Austin, Texas" });
    expect(result.status).toBe(502);
    expect(result.body).toMatchObject({ code: "AI_EMPTY_RESPONSE" });
    expect(result.body).not.toHaveProperty("congressionalDistrict");
  });

  it("rejects malformed Gemini JSON rather than presenting it as guidance", async () => {
    generateContent.mockResolvedValue({ text: '{"contacts": [}' });
    const result = await post("/api/civic/report-guidance", {
      issueType: "Road/Infrastructure",
      description: "A broken sidewalk",
      userLocation: { city: "Austin", state: "Texas" },
    });
    expect(result.status).toBe(502);
    expect(result.body).toMatchObject({ code: "AI_INVALID_RESPONSE" });
    expect(result.body).not.toHaveProperty("guidance");
  });

  it.each([
    { priority: "High", onlineReporting: { available: false }, tips: ["Take a photo"], expectedTimeframe: "Three days" },
    { priority: "High", contacts: [{ name: "City office", phone: "555-0100", website: "https://example.org", description: "Reports" }], tips: ["Take a photo"], expectedTimeframe: "Three days" },
    { priority: "High", contacts: [{ name: "City office", phone: "555-0100", website: "https://example.org", description: "Reports" }], onlineReporting: { available: true }, expectedTimeframe: "Three days" },
  ])("rejects valid JSON missing required report guidance fields", async (incomplete) => {
    generateContent.mockResolvedValueOnce({ text: JSON.stringify(incomplete) })
      .mockResolvedValueOnce({ text: JSON.stringify({
        priority: "High",
        contacts: [{ name: "City office", phone: "555-0100", website: "https://example.org", description: "Reports" }],
        onlineReporting: { available: false },
        expectedTimeframe: "Three days",
        tips: ["Take a photo"],
      }) });
    const request = {
      issueType: "Road/Infrastructure",
      description: "A broken sidewalk",
      userLocation: { city: "Austin", state: "Texas" },
    };
    const first = await post("/api/civic/report-guidance", request);
    expect(first.status).toBe(502);
    expect(first.body).toMatchObject({ code: "AI_INVALID_RESPONSE" });
    expect(first.body).not.toHaveProperty("guidance");

    const second = await post("/api/civic/report-guidance", request);
    expect(second.status).toBe(200);
    expect(second.body.guidance.contacts[0].name).toBe("City office");
    expect(generateContent).toHaveBeenCalledTimes(2);
  });

  it("evicts rejected district data so the next request regenerates it", async () => {
    const location = "Boise, Idaho";
    generateContent
      .mockResolvedValueOnce({ text: '{"notes":"Unknown"}' })
      .mockResolvedValueOnce({ text: '{"municipality":"Boise","notes":"Local info"}' });
    const first = await post("/api/civic/district-info", { location });
    expect(first.status).toBe(502);
    expect(first.body.code).toBe("AI_INVALID_RESPONSE");
    expect(cache.get(`district:${location.toLowerCase()}`)).toBeUndefined();

    const second = await post("/api/civic/district-info", { location });
    expect(second.status).toBe(200);
    expect(second.body.municipality).toBe("Boise");
    expect(generateContent).toHaveBeenCalledTimes(2);
  });

  it("rejects a poisoned cached result instead of serving it repeatedly", async () => {
    const key = "district:reno, nevada";
    cache.set(key, { notes: "Not available" });
    generateContent.mockResolvedValue({ text: '{"municipality":"Reno"}' });
    const first = await post("/api/civic/district-info", { location: "Reno, Nevada" });
    expect(first.status).toBe(502);
    expect(cache.get(key)).toBeUndefined();
    const second = await post("/api/civic/district-info", { location: "Reno, Nevada" });
    expect(second.status).toBe(200);
    expect(generateContent).toHaveBeenCalledTimes(1);
  });

  it("requires a location for report guidance without calling Gemini or returning Puerto Rico defaults", async () => {
    const result = await post("/api/civic/report-guidance", {
      issueType: "Public Safety",
      description: "Broken streetlight",
    });
    expect(result.status).toBe(400);
    expect(result.body.code).toBe("LOCATION_REQUIRED");
    expect(JSON.stringify(result.body)).not.toMatch(/Puerto Rico|San Juan/i);
    expect(generateContent).not.toHaveBeenCalled();
  });

  it("requires the authenticated user's location for the digest, not an unrelated caller location", async () => {
    vi.spyOn(storage, "getUser").mockResolvedValueOnce(undefined);
    const result = await post("/api/digest", {
      userId: "test-user", location: "San Juan, Puerto Rico",
    });
    expect(result.status).toBe(400);
    expect(result.body.code).toBe("LOCATION_REQUIRED");
    expect(generateContent).not.toHaveBeenCalled();
  });
});