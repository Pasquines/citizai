import { sql } from "drizzle-orm";
import { db } from "./db";
import { openGitHubIssue } from "./feedback";

// A daily budget for Gemini, with a hard stop. Every call to the model goes through withDailyBudget():
// before a call, today's requests and estimated cost are checked, and once either reaches its limit no
// more calls are made until the next day (UTC). Cached AI answers keep working, since they don't call
// Gemini. When the limit is first hit each day, the team gets an alert: a GitHub issue labeled "alert",
// which GitHub emails to the people watching the repository (and to ALERT_ASSIGNEE, if set).
// Limits and prices are settings (secrets), so they can change without a code change:
//   GEMINI_DAILY_BUDGET_USD (default 2), GEMINI_DAILY_REQUEST_LIMIT (default 2000),
//   GEMINI_PRICE_INPUT_PER_M and GEMINI_PRICE_OUTPUT_PER_M (USD per million tokens; defaults 0.30 and 2.50,
//   Google's published standard rates for Gemini 2.5 Flash, the model Citizai uses; thinking counts as output).

export type Budget = { usdPerDay: number; requestsPerDay: number; inputPerM: number; outputPerM: number };
export type Spend = { requests: number; inputTokens: number; outputTokens: number; alerted: boolean };

const positive = (value: string | undefined, fallback: number) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};
export function budgetFromEnv(env = process.env): Budget {
  return {
    usdPerDay: positive(env.GEMINI_DAILY_BUDGET_USD, 2),
    requestsPerDay: positive(env.GEMINI_DAILY_REQUEST_LIMIT, 2000),
    inputPerM: positive(env.GEMINI_PRICE_INPUT_PER_M, 0.3),
    outputPerM: positive(env.GEMINI_PRICE_OUTPUT_PER_M, 2.5),
  };
}

export const estimatedCost = (spend: Pick<Spend, "inputTokens" | "outputTokens">, budget: Budget) =>
  spend.inputTokens / 1e6 * budget.inputPerM + spend.outputTokens / 1e6 * budget.outputPerM;

/** Why today's budget is used up, or null if it isn't. */
export function limitReached(spend: Spend, budget: Budget): "requests" | "cost" | null {
  if (spend.requests >= budget.requestsPerDay) return "requests";
  if (estimatedCost(spend, budget) >= budget.usdPerDay) return "cost";
  return null;
}

export class AiBudgetExceeded extends Error {
  status = 503;
  code = "AI_DAILY_LIMIT";
  constructor() { super("Citizai's AI features have reached today's limit. They'll be back tomorrow."); }
}

export type SpendStore = {
  get(day: string): Promise<Spend>;
  addRequest(day: string): Promise<void>;
  addTokens(day: string, input: number, output: number): Promise<void>;
  /** True only for the first caller each day, so the alert goes out once. */
  claimAlert(day: string): Promise<boolean>;
};

export function memoryStore(): SpendStore {
  const days = new Map<string, Spend>();
  const of = (day: string) => days.get(day) ?? days.set(day, { requests: 0, inputTokens: 0, outputTokens: 0, alerted: false }).get(day)!;
  return {
    async get(day) { return { ...of(day) }; },
    async addRequest(day) { of(day).requests++; },
    async addTokens(day, input, output) { const s = of(day); s.inputTokens += input; s.outputTokens += output; },
    async claimAlert(day) { const s = of(day); if (s.alerted) return false; s.alerted = true; return true; },
  };
}

export function databaseStore(): SpendStore {
  let ready: Promise<unknown> | null = null;
  const table = () => (ready ??= db.execute(sql`CREATE TABLE IF NOT EXISTS ai_spend_daily (day date PRIMARY KEY, requests integer NOT NULL DEFAULT 0,
    input_tokens bigint NOT NULL DEFAULT 0, output_tokens bigint NOT NULL DEFAULT 0, alerted boolean NOT NULL DEFAULT false)`).catch(error => { ready = null; throw error; }));
  return {
    async get(day) {
      await table();
      const { rows } = await db.execute(sql`SELECT requests, input_tokens, output_tokens, alerted FROM ai_spend_daily WHERE day = ${day}`);
      const row = rows[0] as Record<string, unknown> | undefined;
      return { requests: Number(row?.requests ?? 0), inputTokens: Number(row?.input_tokens ?? 0), outputTokens: Number(row?.output_tokens ?? 0), alerted: !!row?.alerted };
    },
    async addRequest(day) {
      await table();
      await db.execute(sql`INSERT INTO ai_spend_daily (day, requests) VALUES (${day}, 1) ON CONFLICT (day) DO UPDATE SET requests = ai_spend_daily.requests + 1`);
    },
    async addTokens(day, input, output) {
      await table();
      await db.execute(sql`INSERT INTO ai_spend_daily (day, input_tokens, output_tokens) VALUES (${day}, ${input}, ${output})
        ON CONFLICT (day) DO UPDATE SET input_tokens = ai_spend_daily.input_tokens + excluded.input_tokens, output_tokens = ai_spend_daily.output_tokens + excluded.output_tokens`);
    },
    async claimAlert(day) {
      await table();
      const { rows } = await db.execute(sql`INSERT INTO ai_spend_daily (day, alerted) VALUES (${day}, true)
        ON CONFLICT (day) DO UPDATE SET alerted = true WHERE ai_spend_daily.alerted = false RETURNING day`);
      return rows.length > 0;
    },
  };
}

export const utcDay = (now = new Date()) => now.toISOString().slice(0, 10);

/** The alert: a GitHub issue labeled "alert". */
export function budgetAlert(day: string, reason: "requests" | "cost", spend: Spend, budget: Budget) {
  const cost = estimatedCost(spend, budget).toFixed(2);
  const assignee = process.env.ALERT_ASSIGNEE?.trim();
  return {
    title: `Daily AI limit reached (${day})`,
    body: [
      `Citizai stopped calling Gemini for the rest of ${day} (UTC): the daily ${reason === "cost" ? `budget of $${budget.usdPerDay.toFixed(2)}` : `limit of ${budget.requestsPerDay} requests`} was reached.`,
      "",
      `- Requests: ${spend.requests}`,
      `- Tokens: ${spend.inputTokens} in, ${spend.outputTokens} out (estimated $${cost} at $${budget.inputPerM} and $${budget.outputPerM} per million)`,
      "",
      "Cached AI answers still work. AI features come back at midnight UTC. To change the limits, set GEMINI_DAILY_BUDGET_USD or GEMINI_DAILY_REQUEST_LIMIT in the app's secrets.",
    ].join("\n"),
    labels: ["alert"],
    ...(assignee ? { assignees: [assignee] } : {}),
  };
}

type GenerateContent = (params: any) => Promise<{ usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number; thoughtsTokenCount?: number } }>;

/** Wraps a Gemini client's generateContent with the daily budget. */
export function withDailyBudget<T extends { models: { generateContent: GenerateContent } }>(client: T, deps: {
  store?: SpendStore; budget?: Budget; now?: () => Date; alert?: (issue: ReturnType<typeof budgetAlert>) => Promise<unknown>;
} = {}): T {
  const store = deps.store ?? (process.env.DATABASE_URL ? databaseStore() : memoryStore());
  const budget = deps.budget ?? budgetFromEnv();
  const now = deps.now ?? (() => new Date());
  const alert = deps.alert ?? (issue => openGitHubIssue(issue));
  const original = client.models.generateContent.bind(client.models);
  const notify = async (day: string, spend: Spend) => {
    const reason = limitReached(spend, budget);
    if (!reason || spend.alerted) return;
    if (!(await store.claimAlert(day))) return;
    console.error(`[AI budget] Daily limit reached (${reason}); Gemini calls stop until tomorrow (UTC).`);
    await alert(budgetAlert(day, reason, spend, budget)).catch(error => console.error("[AI budget] Alert failed:", error));
  };
  client.models.generateContent = (async (params: unknown) => {
    const day = utcDay(now());
    const before = await store.get(day);
    if (limitReached(before, budget)) {
      void notify(day, before);
      throw new AiBudgetExceeded();
    }
    await store.addRequest(day);
    const response = await original(params);
    const usage = response?.usageMetadata;
    const input = usage?.promptTokenCount ?? 0;
    const output = (usage?.candidatesTokenCount ?? 0) + (usage?.thoughtsTokenCount ?? 0);
    if (input || output) await store.addTokens(day, input, output);
    void store.get(day).then(after => notify(day, after)).catch(() => {});
    return response;
  }) as T["models"]["generateContent"];
  return client;
}

/** Today's use, for the team's usage page. */
export async function spendToday(store: SpendStore = process.env.DATABASE_URL ? databaseStore() : memoryStore(), budget = budgetFromEnv(), now = new Date()) {
  const spend = await store.get(utcDay(now));
  return { day: utcDay(now), ...spend, estimatedUsd: Number(estimatedCost(spend, budget).toFixed(4)), budgetUsd: budget.usdPerDay, requestLimit: budget.requestsPerDay, stopped: !!limitReached(spend, budget) };
}
