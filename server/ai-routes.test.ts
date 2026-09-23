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