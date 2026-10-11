import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Article } from "@shared/schema";
vi.mock("./shared-ai-cache", async importOriginal => {
  const actual = await importOriginal<typeof import("./shared-ai-cache")>();
  const { testAiRepository } = await import("./ai-cache-test-utils");
  return { ...actual, sharedAiCache: new actual.SharedAiCache(testAiRepository) };
});
import { getArticleAiOutput, getSharedTranslation } from "./article-ai";
import { testAiRepository } from "./ai-cache-test-utils";

const article: Article = {
  id: "shared-news", title: "World Baseball Classic update", summary: "Latest baseball news.",
  source: "Newsroom", url: "https://example.com/story", language: "en",
  publishedAt: new Date("2026-10-10"), createdAt: null, eventDate: null,
  isEvent: false, matchedInterests: ["Technology"],
};
beforeEach(() => testAiRepository.clear());

describe("on-demand article-level outputs", () => {
  it("generates a summary once and invalidates only when canonical content changes", async () => {
    const generate = vi.fn(async () => "A summary of the news.");
    const request = { kind: "summary" as const, language: "en" as const };
    await getArticleAiOutput(article, request, generate);
    await getArticleAiOutput({ ...article, publishedAt: new Date("2026-10-11") }, request, generate);
    expect(generate).toHaveBeenCalledTimes(1);
    await getArticleAiOutput({ ...article, summary: "Updated article content." }, request, generate);
    expect(generate).toHaveBeenCalledTimes(2);
  });

  it("separates translation languages and shares results with the existing translation API", async () => {
    const generate = vi.fn(async () => "Texto traducido");
    const text = `${article.title}\n\n${article.summary}`;
    await getSharedTranslation(text, "es", () => generate());
    const result = await getArticleAiOutput(article, { kind: "translation", language: "es" }, generate);
    expect(result.value).toEqual({ translation: "Texto traducido" });
    expect(generate).toHaveBeenCalledTimes(1);
    await getArticleAiOutput(article, { kind: "translation", language: "fr" }, generate);
    expect(generate).toHaveBeenCalledTimes(2);
  });

  it("stores topic/digest building blocks without adding Gemini calls or changing feed tags", async () => {
    const generate = vi.fn(async () => "Should not be generated");
    expect((await getArticleAiOutput(article, { kind: "topics", language: "en" }, generate)).value)
      .toEqual({ topics: ["Sports & Recreation"] });
    expect((await getArticleAiOutput(article, { kind: "digest-block", language: "es" }, generate)).value)
      .toMatchObject({ title: article.title, summary: article.summary, source: article.source });
    expect(generate).not.toHaveBeenCalled();
  });

  it("translates a shared summary rather than summarizing the article again for each language", async () => {
    const generate = vi.fn().mockResolvedValueOnce("A canonical English summary.")
      .mockResolvedValueOnce("Un resumen en español.");
    await getArticleAiOutput(article, { kind: "summary", language: "en" }, generate);
    expect((await getArticleAiOutput(article, { kind: "summary", language: "es" }, generate)).value)
      .toEqual({ summary: "Un resumen en español." });
    await getArticleAiOutput(article, { kind: "summary", language: "es" }, generate);
    expect(generate).toHaveBeenCalledTimes(2);
    expect(generate.mock.calls[1][0]).toMatch(/^Translate this text into Spanish/);
  });

  it("persists one valid fact-check, not malformed/empty/provider-error responses", async () => {
    const request = { kind: "fact-check" as const, language: "en" as const };
    const generate = vi.fn().mockResolvedValueOnce('{"verdict":"TRUE"}')
      .mockResolvedValueOnce(JSON.stringify({ verdict: "UNVERIFIABLE", explanation: "Insufficient evidence.", sources: [] }));
    await expect(getArticleAiOutput(article, request, generate)).rejects.toThrow();
    expect(testAiRepository.rows.size).toBe(0);
    await getArticleAiOutput(article, request, generate);
    await getArticleAiOutput(article, request, generate);
    expect(generate).toHaveBeenCalledTimes(2);
  });

  it("does not cache empty summaries or error placeholders as successful article output", async () => {
    const request = { kind: "summary" as const, language: "en" as const };
    await expect(getArticleAiOutput(article, request, async () => " ")).rejects.toThrow();
    await expect(getArticleAiOutput(article, request, async () => "Sorry, I cannot summarize this.")).rejects.toThrow();
    expect(testAiRepository.rows.size).toBe(0);
  });
});
