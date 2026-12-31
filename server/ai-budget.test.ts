// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
vi.mock("./db", () => ({ db: {} }));
import { AiBudgetExceeded, budgetAlert, budgetFromEnv, estimatedCost, limitReached, memoryStore, withDailyBudget, type Budget } from "./ai-budget";

const budget: Budget = { usdPerDay: 1, requestsPerDay: 3, inputPerM: 0.3, outputPerM: 2.5 };
const usage = (input: number, output: number, thoughts = 0) => ({ usageMetadata: { promptTokenCount: input, candidatesTokenCount: output, thoughtsTokenCount: thoughts } });

describe("daily Gemini budget", () => {
  it("reads limits and prices from settings, with safe defaults", () => {
    expect(budgetFromEnv({})).toEqual({ usdPerDay: 2, requestsPerDay: 2000, inputPerM: 0.3, outputPerM: 2.5 });
    expect(budgetFromEnv({ GEMINI_DAILY_BUDGET_USD: "5", GEMINI_DAILY_REQUEST_LIMIT: "-1" })).toMatchObject({ usdPerDay: 5, requestsPerDay: 2000 });
    expect(estimatedCost({ inputTokens: 1_000_000, outputTokens: 200_000 }, budget)).toBeCloseTo(0.8);
    expect(limitReached({ requests: 3, inputTokens: 0, outputTokens: 0, alerted: false }, budget)).toBe("requests");
    expect(limitReached({ requests: 1, inputTokens: 0, outputTokens: 400_000, alerted: false }, budget)).toBe("cost");
    expect(limitReached({ requests: 1, inputTokens: 10, outputTokens: 10, alerted: false }, budget)).toBeNull();
  });

  it("stops calling Gemini once the day's limit is reached, alerts once, and starts again the next day", async () => {
    const generate = vi.fn(async () => usage(1000, 100, 50));
    const alert = vi.fn(async () => ({}));
    let now = new Date("2026-12-30T10:00:00Z");
    const client = withDailyBudget({ models: { generateContent: generate } }, { store: memoryStore(), budget, now: () => now, alert });
    for (let i = 0; i < 3; i++) await client.models.generateContent({ contents: "x" });
    await expect(client.models.generateContent({ contents: "x" })).rejects.toBeInstanceOf(AiBudgetExceeded);
    await expect(client.models.generateContent({ contents: "x" })).rejects.toMatchObject({ status: 503, code: "AI_DAILY_LIMIT" });
    expect(generate).toHaveBeenCalledTimes(3);
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(alert).toHaveBeenCalledTimes(1);
    expect(alert.mock.calls[0][0]).toMatchObject({ title: "Daily AI limit reached (2026-12-30)", labels: ["alert"] });
    now = new Date("2026-12-31T00:01:00Z");
    await client.models.generateContent({ contents: "x" });
    expect(generate).toHaveBeenCalledTimes(4);
  });

  it("counts thinking tokens as output toward the cost limit", async () => {
    const store = memoryStore();
    const client = withDailyBudget({ models: { generateContent: async () => usage(0, 100_000, 300_000) } }, { store, budget, now: () => new Date("2026-12-30T10:00:00Z"), alert: async () => {} });
    await client.models.generateContent({});
    expect(await store.get("2026-12-30")).toMatchObject({ requests: 1, outputTokens: 400_000 });
    await expect(client.models.generateContent({})).rejects.toBeInstanceOf(AiBudgetExceeded);
  });

  it("writes an alert that says what happened and how to change it", () => {
    const issue = budgetAlert("2026-12-30", "cost", { requests: 40, inputTokens: 2_000_000, outputTokens: 200_000, alerted: false }, budget);
    expect(issue.body).toContain("the daily budget of $1.00 was reached");
    expect(issue.body).toContain("estimated $1.10");
    expect(issue.body).toContain("GEMINI_DAILY_BUDGET_USD");
  });
});
