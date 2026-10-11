import { afterEach, describe, expect, it, vi } from "vitest";
import { AiCacheError, SharedAiCache, aiCacheKey, contentHash, type AiCacheSpec } from "./shared-ai-cache";
import { TestAiCacheRepository } from "./ai-cache-test-utils";
import { sharedRequestSpec } from "./ai-cache-policy";

const spec = (overrides: Partial<AiCacheSpec> = {}): AiCacheSpec => ({
  scope: "article", entityKey: "example:summary", language: "en",
  contentHash: contentHash("Article content"), ttlMs: null,
  valid: value => typeof value === "string" && value.trim().length > 0,
  ...overrides,
});
afterEach(() => vi.restoreAllMocks());

describe("persistent shared AI cache lifecycle", () => {
  it("does nothing until requested, then persists across fresh cache instances", async () => {
    const repo = new TestAiCacheRepository();
    const generate = vi.fn(async () => "Summary");
    const first = new SharedAiCache(repo);
    expect(repo.rows.size).toBe(0);
    expect(generate).not.toHaveBeenCalled();
    expect((await first.getOrGenerate(spec(), generate)).hit).toBe(false);
    const restarted = new SharedAiCache(repo);
    expect(await restarted.getOrGenerate(spec(), generate)).toEqual({ value: "Summary", hit: true });
    expect(generate).toHaveBeenCalledTimes(1);
  });

  it("regenerates only for changed content or requested language, not passage of time", async () => {
    const repo = new TestAiCacheRepository(), service = new SharedAiCache(repo);
    const generate = vi.fn(async () => "Output");
    await service.getOrGenerate(spec(), generate);
    const now = Date.now();
    vi.spyOn(Date, "now").mockReturnValue(now + 365 * 86400000);
    await service.getOrGenerate(spec(), generate);
    await service.getOrGenerate(spec({ language: "es" }), generate);
    await service.getOrGenerate(spec({ contentHash: contentHash("Updated article") }), generate);
    expect(generate).toHaveBeenCalledTimes(3);
  });

  it("expires generic civic content at millisecond TTLs", async () => {
    const repo = new TestAiCacheRepository(), service = new SharedAiCache(repo);
    const generate = vi.fn(async () => "Civic explanation");
    const civic = spec({ scope: "civic", ttlMs: 3 * 86400000 });
    const now = Date.now();
    await service.getOrGenerate(civic, generate);
    vi.spyOn(Date, "now").mockReturnValue(now + 86400000);
    await service.getOrGenerate(civic, generate);
    expect(generate).toHaveBeenCalledTimes(1);
    vi.mocked(Date.now).mockReturnValue(now + 4 * 86400000);
    await service.getOrGenerate(civic, generate);
    expect(generate).toHaveBeenCalledTimes(2);
  });

  it("deduplicates simultaneous requests in one process and across two instances", async () => {
    const repo = new TestAiCacheRepository(), a = new SharedAiCache(repo), b = new SharedAiCache(repo);
    const generate = vi.fn(async () => {
      await new Promise(resolve => setTimeout(resolve, 20));
      return "Shared result";
    });
    const results = await Promise.all([
      a.getOrGenerate(spec(), generate), a.getOrGenerate(spec(), generate), b.getOrGenerate(spec(), generate),
    ]);
    expect(results.map(result => result.value)).toEqual(["Shared result", "Shared result", "Shared result"]);
    expect(generate).toHaveBeenCalledTimes(1);
  });

  it("never stores invalid outputs or provider failures, and lets a retry succeed", async () => {
    const repo = new TestAiCacheRepository(), service = new SharedAiCache(repo);
    await expect(service.getOrGenerate(spec(), async () => "")).rejects.toBeInstanceOf(AiCacheError);
    expect(repo.rows.size).toBe(0);
    await expect(service.getOrGenerate(spec(), async () => { throw new Error("Provider failed"); })).rejects.toThrow();
    expect(repo.rows.size).toBe(0);
    expect((await service.getOrGenerate(spec(), async () => "Recovered")).value).toBe("Recovered");
  });

  it("evicts a corrupted stored result before regeneration", async () => {
    const repo = new TestAiCacheRepository(), service = new SharedAiCache(repo);
    repo.rows.set(aiCacheKey(spec()), { value: "", expiresAt: null });
    const generate = vi.fn(async () => "Valid replacement");
    await service.getOrGenerate(spec(), generate);
    expect(generate).toHaveBeenCalledTimes(1);
  });
});

describe("only user-independent features are opted into shared storage", () => {
  it.each(["analyze-impact", "civic-chat", "digest", "civic/daily-briefing", "civic/report-guidance",
    "civic/position-suggestions", "civic/generate-letter", "civic/enhance-message", "civic/issues-for-me"])(
    "keeps %s outside generic shared storage", route => {
      expect(sharedRequestSpec(`/api/${route}`, { location: "Austin", userId: "one", interests: ["Housing"] }, () => true)).toBeUndefined();
    });
  it("separates jurisdictions and topic/language while ignoring user identity", () => {
    const path = "/api/civic/tenant-rights";
    const one = sharedRequestSpec(path, { location: "Austin", language: "en", userId: "one" }, () => true)!;
    const two = sharedRequestSpec(path, { location: "Austin", language: "en", userId: "two" }, () => true)!;
    const other = sharedRequestSpec(path, { location: "Boston", language: "en" }, () => true)!;
    expect(aiCacheKey(one)).toBe(aiCacheKey(two));
    expect(aiCacheKey(one)).not.toBe(aiCacheKey(other));
    expect(one.ttlMs).toBe(3 * 86400000);
  });
});
