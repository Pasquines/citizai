// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import express from "express";
import type { Server } from "node:http";

const generateContent = vi.hoisted(() => vi.fn());
vi.mock("./shared-ai-cache", async importOriginal => {
  const actual = await importOriginal<typeof import("./shared-ai-cache")>();
  const { testAiRepository } = await import("./ai-cache-test-utils");
  return { ...actual, sharedAiCache: new actual.SharedAiCache(testAiRepository) };
});
vi.mock("@google/genai", () => ({
  GoogleGenAI: class {
    models = { generateContent };
  },
}));
vi.mock("./middlewares/requireAuth", () => ({
    requireAuth: (req: any, res: any, next: any) => {
      if (req.headers["x-test-denied"] === "true") return res.status(401).json({ error: "Sign in required" });
    req.dbUser = { id: "test-user" };
    next();
  },
  requireOwnedUser: (_req: any, _res: any, next: any) => next(),
}));

// These tests cover the old handlers; production answers 410 (server/retired-ai.ts).
process.env.CITIZAI_LEGACY_AI_TOOLS = "on";
import { registerRoutes } from "./routes";
import { cache } from "./cache";
import { storage } from "./storage";
import { testAiRepository } from "./ai-cache-test-utils";

let listener: Server;
let base: string;
const post = async (path: string, body: object, headers: Record<string, string> = {}) => {
  const response = await fetch(base + path, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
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
  vi.restoreAllMocks();
  cache.clear();
  testAiRepository.clear();
  generateContent.mockReset();
});

describe("shared AI caching at the HTTP boundary", () => {
  it("reuses a generic civic result across different users", async () => {
    generateContent.mockResolvedValue({ text: JSON.stringify({ overview: "A district overview", representatives: [] }) });
    // Use a generic route with a known validated success fixture.
    generateContent.mockResolvedValue({ text: JSON.stringify({
      alerts: [{ scam: "Phone scam", type: "phone", description: "Fraud", redFlags: ["Gift cards"], howToReport: "FTC" }],
    }) });
    const one = await post("/api/civic/scam-prevention", { location: "Austin, Texas", language: "en", userId: "one" });
    const two = await post("/api/civic/scam-prevention", { location: "Austin, Texas", language: "en", userId: "two" });
    expect(one.status).toBe(200);
    expect(two.body).toEqual(one.body);
    expect(generateContent).toHaveBeenCalledTimes(1);
    cache.clear(); // Simulate losing the old process-local cache.
    expect((await post("/api/civic/scam-prevention", { location: "Austin, Texas", language: "en" })).status).toBe(200);
    expect(generateContent).toHaveBeenCalledTimes(1);
  });

  it("shares translations by the entire text and target language, not a truncated prefix", async () => {
    generateContent.mockResolvedValueOnce({ text: "Translation A" }).mockResolvedValueOnce({ text: "Translation B" })
      .mockResolvedValueOnce({ text: "French translation" });
    const common = "Identical opening ".repeat(12);
    const first = { text: `${common}first`, targetLanguage: "es" };
    expect((await post("/api/translate", first)).body.translation).toBe("Translation A");
    expect((await post("/api/translate", { ...first, sourceLanguage: "en" })).body.translation).toBe("Translation A");
    expect((await post("/api/translate", { text: `${common}other`, targetLanguage: "es" })).body.translation).toBe("Translation B");
    expect((await post("/api/translate", { ...first, targetLanguage: "fr" })).body.translation).toBe("French translation");
    expect(generateContent).toHaveBeenCalledTimes(3);
  });

  it("does not persist a failed translation as success", async () => {
    generateContent.mockResolvedValueOnce({ text: "   " }).mockResolvedValueOnce({ text: "Good translation" });
    const body = { text: "A request for translation", targetLanguage: "es" };
    expect((await post("/api/translate", body)).status).toBe(502);
    expect(testAiRepository.rows.size).toBe(0);
    expect((await post("/api/translate", body)).status).toBe(200);
    expect(generateContent).toHaveBeenCalledTimes(2);
  });

  it("does not share chat responses between requests", async () => {
    const profile = vi.spyOn(storage, "getUser").mockResolvedValue({
      id: "test-user", location: "Austin, Texas",
    } as Awaited<ReturnType<typeof storage.getUser>>);
    generateContent.mockResolvedValue({ text: "A conversational answer" });
    const body = { message: "What can I do?", history: [], location: "Austin, Texas", language: "en" };
    expect((await post("/api/civic-chat", body)).status).toBe(200);
    expect((await post("/api/civic-chat", body)).status).toBe(200);
    expect(generateContent).toHaveBeenCalledTimes(2);
    expect(testAiRepository.rows.size).toBe(0);
    profile.mockRestore();
  });

  it("authenticates protected bill search before any shared cache lookup", async () => {
    const read = vi.spyOn(testAiRepository, "read");
    expect((await post("/api/bills/search", { query: "Housing", state: "TX" }, { "x-test-denied": "true" })).status).toBe(401);
    expect(read).not.toHaveBeenCalled();
    expect(generateContent).not.toHaveBeenCalled();
    read.mockRestore();
  });

  it("serves the demand-only article API from canonical stored article content", async () => {
    const stored = {
      id: "article-api-test", title: "A new housing law", summary: "The council approved a law.",
      source: "Newsroom", url: "https://example.com/news", publishedAt: new Date(),
      createdAt: null, language: "en", isEvent: false, eventDate: null, matchedInterests: [],
    };
    const lookup = vi.spyOn(storage, "getArticlesByIds").mockResolvedValue([stored]);
    generateContent.mockResolvedValue({ text: "A shared summary of this law." });
    const body = { kind: "summary", language: "en", articleSummary: "Untrusted override" };
    expect((await post("/api/articles/article-api-test/ai", body)).body.summary).toBe("A shared summary of this law.");
    expect((await post("/api/articles/article-api-test/ai", body)).status).toBe(200);
    expect(generateContent).toHaveBeenCalledTimes(1);
    expect(generateContent.mock.calls[0][0].contents).toContain(stored.summary);
    expect(generateContent.mock.calls[0][0].contents).not.toContain("Untrusted override");
    lookup.mockRestore();
  });
});

describe("AI response safety at the HTTP boundary", () => {
  it.each([
    {
      path: "/api/civic/civics-quiz", key: "none",
      invalid: { questions: [{ question: "Who votes?", correctIndex: 0, explanation: "Citizens." }] },
      valid: { questions: [{ question: "Who votes?", options: ["Citizens", "Only senators"], correctIndex: 0, explanation: "Citizens." }] },
    },
    {
      path: "/api/civic/scam-prevention", key: "scam-prevention:Austin, Texas:en",
      invalid: { alerts: [{ scam: "Phone scam", type: "phone", description: "Fraud", howToReport: "Call FTC" }] },
      valid: { alerts: [{ scam: "Phone scam", type: "phone", description: "Fraud", redFlags: ["Gift card request"], howToReport: "Call FTC" }] },
    },
    {
      path: "/api/civic/neighborhood-profile", key: "neighborhood-profile:Austin, Texas:en",
      invalid: { neighborhood: "Downtown", city: "Austin", stats: [{ label: "Population" }] },
      valid: {
        neighborhood: "Downtown", city: "Austin", stats: [{ label: "Population", value: "1000" }],
        recentInvestments: [], concerns: [], amenities: [], civicOrgs: [],
      },
    },
    {
      path: "/api/civic/issues-for-me", key: "issues_for_me:austin, texas:general civic issues",
      invalid: { issues: [{ issue: "Roads" }] },
      valid: { issues: [{ issue: "Roads", relevance: "Local repairs", action: "Contact council", urgency: "high" }] },
    },
    {
      path: "/api/civic/local-stats", key: "civic_stats:austin, texas",
      invalid: { stats: [{ label: "Population" }] },
      valid: { stats: [{ label: "Population", value: "1M", context: "Census" }] },
    },
    {
      path: "/api/civic/school-board", key: "school_board:austin, texas",
      invalid: { items: [{ topic: "School budget", date: "October", status: "Open", impact: "Funding" }] },
      valid: { items: [{ topic: "School budget", type: "budget", date: "October", status: "Open", impact: "Funding", actionUrl: null }] },
    },
    {
      path: "/api/civic/open-meetings", key: "open-meetings:Austin, Texas:en",
      invalid: { meetings: [{ body: "Council", nextDate: "October" }] },
      valid: { meetings: [{ body: "Council", type: "city-council", nextDate: "October", time: "6 PM", location: "City hall", virtualOption: false, publicCommentAllowed: true, publicCommentFormat: "In person" }] },
    },
    {
      path: "/api/civic/substance-abuse", key: "substance-abuse:Austin, Texas:en",
      invalid: { resources: [{ name: "Clinic", type: "detox", description: "Help", cost: "Free", phone: "555", crisis: false }] },
      valid: { resources: [{ name: "Clinic", type: "detox", description: "Help", accepts: ["Medicaid"], cost: "Free", phone: "555", crisis: false }] },
    },
  ])("evicts incomplete nested lists at $path and regenerates on retry", async ({ path, key, invalid, valid }) => {
    generateContent.mockResolvedValueOnce({ text: JSON.stringify(invalid) })
      .mockResolvedValueOnce({ text: JSON.stringify(valid) });
    const request = { location: "Austin, Texas" };
    expect(await post(path, request)).toMatchObject({ status: 502, body: { code: "AI_INVALID_RESPONSE" } });
    if (key !== "none") expect(cache.get(key)).toBeUndefined();
    expect(await post(path, request)).toMatchObject({ status: 200 });
    expect(generateContent).toHaveBeenCalledTimes(2);
  });

  it("bypasses obsolete memory-cache entries and persists only fresh validated output", async () => {
    const key = "scam-prevention:Austin, Texas:en";
    cache.set(key, { alerts: [{ scam: "Cached scam", type: "phone", description: "Fraud", howToReport: "FTC" }] });
    generateContent.mockResolvedValueOnce({ text: JSON.stringify({
      alerts: [{ scam: "Fresh scam", type: "phone", description: "Fraud", redFlags: ["Gift cards"], howToReport: "FTC" }],
    }) });
    expect(await post("/api/civic/scam-prevention", { location: "Austin, Texas" }))
      .toMatchObject({ status: 200, body: { alerts: [{ scam: "Fresh scam" }] } });
    expect(cache.get(key)).toBeUndefined();
    expect(await post("/api/civic/scam-prevention", { location: "Austin, Texas" }))
      .toMatchObject({ status: 200, body: { alerts: [{ scam: "Fresh scam" }] } });
    expect(generateContent).toHaveBeenCalledTimes(1);
  });

  it.each([
    {
      path: "/api/civic/budget", invalid: { totalBudget: "$1B", lines: "No line items" },
      valid: { totalBudget: "$1B", fiscalYear: "2026", lines: [{ department: "Parks", amount: "$100M", percentOfTotal: 10, trend: "up" }] },
    },
    {
      path: "/api/civic/disaster-prep", invalid: { localRisks: [{ risk: "Flood" }], kitItems: ["Water"] },
      valid: { localRisks: [{ risk: "Flood", level: "high", note: "River" }], kitItems: ["Water"], emergencyContacts: [{ name: "City", number: "311" }] },
    },
    {
      path: "/api/civic/contractor-lookup", invalid: { verificationSteps: ["Check license"], redFlags: ["Cash only"] },
      valid: { licenseBoard: "State board", verificationSteps: ["Check license"], redFlags: ["Cash only"], contractTips: ["Get it in writing"] },
    },
    {
      path: "/api/civic/housing-policy", invalid: { items: [{ program: "Housing" }] },
      valid: { programs: [{ program: "Housing", type: "rental-assistance", eligibility: "Residents", status: "active", description: "Local housing support" }] },
    },
    {
      path: "/api/civic/pollution-report", invalid: { localFacts: [{ fact: "Air pollution", detail: "Local" }] },
      valid: { localFacts: [{ fact: "Air pollution", detail: "Local", risk: "medium" }], resources: [{ name: "EPA", type: "air-quality", description: "Air quality", whatYouCanDo: "Check levels" }] },
    },
    {
      path: "/api/civic/naturalization", invalid: { steps: [{ step: 1, title: "Apply" }] },
      valid: { processingTime: "Six months", steps: [{ step: 1, title: "Apply", description: "File form" }], resources: [{ name: "USCIS", description: "Help" }] },
    },
    {
      path: "/api/civic/animal-rights", invalid: { rights: [{ topic: "Animal welfare" }] },
      valid: { rights: [{ topic: "Animal welfare", type: "cruelty-laws", description: "Report cruelty" }] },
    },
    {
      path: "/api/civic/nonprofit-directory", invalid: { nonprofits: [{ name: "Food bank", focus: "food" }] },
      valid: { nonprofits: [{ name: "Food bank", focus: "food", mission: "Reduce hunger", volunteerOpportunities: ["Packing"] }] },
    },
    {
      path: "/api/civic/public-library",
      invalid: { branches: [], services: ["Computer access"] },
      valid: { branches: [{ name: "Main", hours: "9 to 5" }], services: [{ name: "Computers", type: "computer-access", description: "Free access", cost: "Free", requiresCard: false }] },
    },
    {
      path: "/api/civic/workers-comp",
      invalid: { rights: ["Medical care"], steps: [], resources: [], weeklyBenefitRate: "66%" },
      valid: { rights: [{ right: "Medical care", detail: "Covered" }], steps: [{ step: 1, title: "Report injury", description: "Tell employer" }], resources: [{ name: "State agency", type: "state-agency", description: "Assistance", cost: "Free" }], weeklyBenefitRate: "66%" },
    },
    {
      path: "/api/civic/water-quality-report",
      invalid: { contaminants: [{ name: "Lead", level: "Low" }], resources: [] },
      valid: { contaminants: [{ name: "Lead", source: "Pipes", epaLimit: "15 ppb", healthEffect: "Harmful", status: "monitoring" }], resources: [{ name: "Utility", type: "utility", description: "Water report" }] },
    },
    {
      path: "/api/civic/rent-assistance",
      invalid: { programs: [{ name: "Rent help", type: "emergency-rent" }] },
      valid: { programs: [{ name: "Rent help", type: "emergency-rent", description: "Assistance", eligibility: "Residents", applicationStatus: "open" }] },
    },
    {
      path: "/api/civic/safety-alerts",
      invalid: { alerts: [{ title: "Advisory", type: "weather", description: "Rain", actionRequired: "Stay indoors" }] },
      valid: { alerts: [{ title: "Advisory", type: "weather", description: "Rain", severity: "advisory", actionRequired: "Stay indoors" }] },
    },
    {
      path: "/api/civic/child-support",
      invalid: { keyFacts: ["Guidelines"], services: [] },
      valid: { keyFacts: [{ fact: "Guidelines", detail: "State formula" }], services: [] },
    },
    {
      path: "/api/civic/foster-care",
      invalid: { keyFacts: ["Training"], services: [] },
      valid: { keyFacts: [{ fact: "Training", detail: "Required" }], services: [] },
    },
    {
      path: "/api/civic/crime-prevention",
      invalid: { localTips: [], programs: [], reportingGuide: ["Call 311"] },
      valid: { localTips: [], programs: [], reportingGuide: [{ situation: "Non-emergency", contact: "City", number: "311" }] },
    },
    {
      path: "/api/civic/rent-control",
      invalid: { tenantRights: [{ topic: "Notice" }], exemptions: [] },
      valid: { tenantRights: ["Notice before increases"], exemptions: ["New construction"] },
    },
    {
      path: "/api/civic/small-biz-support",
      invalid: { startupSteps: ["Register"], programs: [] },
      valid: { startupSteps: [{ step: 1, title: "Register", description: "File with state" }], programs: [] },
    },
  ])("accepts prompt-shaped $path content but evicts incomplete lists", async ({ path, invalid, valid }) => {
    generateContent.mockResolvedValueOnce({ text: JSON.stringify(invalid) })
      .mockResolvedValueOnce({ text: JSON.stringify(valid) });
    const request = { location: "Austin, Texas" };
    expect(await post(path, request)).toMatchObject({ status: 502, body: { code: "AI_INVALID_RESPONSE" } });
    expect(await post(path, request)).toMatchObject({ status: 200 });
    expect(generateContent).toHaveBeenCalledTimes(2);
  });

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
    const completeDistrict = {
      congressionalDistrict: "Idaho 2", stateLegislativeDistrict: "District 16",
      stateSenatorialDistrict: "District 16", countyOrBorough: "Ada County",
      municipality: "Boise", voterRegistrationUrl: "https://example.org/register",
      pollingLocatorUrl: "https://example.org/polls", notes: "Local info",
    };
    generateContent
      .mockResolvedValueOnce({ text: '{"notes":"Unknown"}' })
      .mockResolvedValueOnce({ text: JSON.stringify(completeDistrict) });
    const first = await post("/api/civic/district-info", { location });
    expect(first.status).toBe(502);
    expect(first.body.code).toBe("AI_INVALID_RESPONSE");
    expect(cache.get(`district:${location.toLowerCase()}`)).toBeUndefined();

    const second = await post("/api/civic/district-info", { location });
    expect(second.status).toBe(200);
    expect(second.body.municipality).toBe("Boise");
    expect(generateContent).toHaveBeenCalledTimes(2);
  });

  it("ignores poisoned legacy cache results instead of carrying them into shared storage", async () => {
    const key = "district:reno, nevada";
    cache.set(key, { notes: "Not available" });
    generateContent.mockResolvedValue({ text: JSON.stringify({
      congressionalDistrict: "Nevada 2", stateLegislativeDistrict: "District 25",
      stateSenatorialDistrict: "District 15", countyOrBorough: "Washoe County",
      municipality: "Reno", voterRegistrationUrl: "https://example.org/register",
      pollingLocatorUrl: "https://example.org/polls", notes: "Local context",
    }) });
    const first = await post("/api/civic/district-info", { location: "Reno, Nevada" });
    expect(first.status).toBe(200);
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
describe("retired AI tools", () => {
  it("answer 410 without calling AI", async () => {
    delete process.env.CITIZAI_LEGACY_AI_TOOLS;
    try {
      generateContent.mockClear();
      for (const path of ["/api/civic/upcoming-deadlines", "/api/civic-help", "/api/elections/upcoming"]) {
        const result = await post(path, { location: "Austin, Texas", question: "When is the deadline?" });
        expect(result.status, path).toBe(410);
        expect(result.body.code).toBe("RETIRED");
      }
      expect(generateContent).not.toHaveBeenCalled();
    } finally {
      process.env.CITIZAI_LEGACY_AI_TOOLS = "on";
    }
  });
});
