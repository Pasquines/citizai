import type { Article } from "@shared/schema";
import { articleSnippet, cleanArticleText, inferArticleTopics } from "@shared/feed-quality";
import { z } from "zod";
import { AiCacheError, contentHash, sharedAiCache } from "./shared-ai-cache";

export const articleAiRequestSchema = z.object({
  kind: z.enum(["summary", "translation", "topics", "digest-block", "fact-check"]),
  language: z.enum(["en", "es", "fr", "de", "pt", "sm", "ch"]).default("en"),
});
type ArticleAiRequest = z.infer<typeof articleAiRequestSchema>;

export function articleContentHash(article: Article) {
  return contentHash([article.title, article.summary, article.source, article.url, article.language]);
}

const nonempty = z.string().trim().min(1);
export const usableAiText = nonempty.refine(value =>
  !/^(?:error\b|sorry\b|(?:i |we )?(?:can't|cannot|could not|unable to) (?:summarize|translate|retrieve|provide)\b|no (?:summary|translation|response) (?:is )?available)/i.test(value));
const outputSchemas = {
  summary: z.object({ summary: usableAiText }),
  translation: z.object({ translation: usableAiText }),
  topics: z.object({ topics: z.array(nonempty) }),
  "digest-block": z.object({ title: nonempty, summary: nonempty, source: nonempty, url: nonempty }),
  "fact-check": z.object({
    verdict: z.enum(["TRUE", "FALSE", "MOSTLY TRUE", "MOSTLY FALSE", "UNVERIFIABLE"]),
    explanation: nonempty, sources: z.array(nonempty),
  }),
};

type GenerateText = (prompt: string) => Promise<string | undefined>;

export function getSharedTranslation(text: string, language: string, generate: () => Promise<string | undefined>) {
  return sharedAiCache.getOrGenerate({
    scope: "translation", entityKey: "text", contentHash: contentHash(text),
    language, ttlMs: null, valid: value => usableAiText.safeParse(value).success,
  }, async () => {
    const value = (await generate())?.trim();
    if (!value) throw new AiCacheError(502, { code: "AI_EMPTY_RESPONSE", error: "The AI service returned no usable content." });
    return value;
  });
}

export async function getArticleAiOutput(
  article: Article, request: ArticleAiRequest, generateText: GenerateText,
): Promise<{ value: unknown; hit: boolean }> {
  const { kind, language } = request;
  return sharedAiCache.getOrGenerate({
    scope: "article", entityKey: `${article.id}:${kind}`,
    contentHash: articleContentHash(article),
    language: kind === "topics" || kind === "digest-block" ? (article.language ?? "en") : language,
    ttlMs: null, valid: value => outputSchemas[kind].safeParse(value).success,
  }, async () => {
    // These already exist without AI. Never add model calls just to warm caches.
    if (kind === "topics") return { topics: inferArticleTopics(article.title, article.summary) };
    if (kind === "digest-block") return {
      title: cleanArticleText(article.title), summary: articleSnippet(article.summary) || cleanArticleText(article.title),
      source: cleanArticleText(article.source), url: article.url,
    };
    const languages = { en: "English", es: "Spanish", fr: "French", de: "German", pt: "Portuguese", sm: "Samoan", ch: "Chamorro" };
    const parsedSourceLanguage = articleAiRequestSchema.shape.language.safeParse(article.language);
    const canonicalLanguage = parsedSourceLanguage.success ? parsedSourceLanguage.data : "en";
    if ((kind === "summary" || kind === "fact-check") && language !== canonicalLanguage) {
      // Summarize/fact-check once in the article's language. Other languages
      // translate the shared result, rather than reanalyzing the same article.
      const canonical = (await getArticleAiOutput(article, { kind, language: canonicalLanguage }, generateText))
        .value as Record<string, unknown>;
      const text = String(kind === "summary" ? canonical.summary : canonical.explanation);
      const translated = await getSharedTranslation(text, language, () => generateText(
        `Translate this text into ${languages[language]}. Return only the translation, without changing its facts:\n\n${text}`,
      ));
      return kind === "summary" ? { summary: translated.value } : { ...canonical, explanation: translated.value };
    }
    const text = `${cleanArticleText(article.title)}\n\n${cleanArticleText(article.summary)}`;
    const instructions = kind === "summary"
      ? `Summarize only the provided article excerpt in ${languages[language]}, in 2-3 sentences. Do not personalize, invent facts or imply you read the full article. Return only the summary.`
      : kind === "translation"
        ? `Translate the supplied article title and excerpt into ${languages[language]}. Return only the translation.`
        : `Fact-check factual claims in this article excerpt using publicly known information. Do not invent verified sources or pretend to browse. Use UNVERIFIABLE when evidence is insufficient. Explain in ${languages[language]}. Return only JSON with verdict (TRUE, FALSE, MOSTLY TRUE, MOSTLY FALSE, or UNVERIFIABLE), explanation, and sources (array of source names/URLs, empty if unverified).`;
    const prompt = `${instructions}\n\nARTICLE EXCERPT:\n${text}`;
    if (kind === "translation") {
      return { translation: (await getSharedTranslation(text, language, () => generateText(prompt))).value };
    }
    const response = (await generateText(prompt))?.trim();
    if (!response) throw new AiCacheError(502, { code: "AI_EMPTY_RESPONSE", error: "The AI service returned no usable content." });
    if (kind === "summary") return { summary: response };
    try {
      const match = response.match(/\{[\s\S]*\}/);
      const parsed = match ? JSON.parse(match[0]) : undefined;
      return outputSchemas["fact-check"].parse(parsed);
    } catch {
      throw new AiCacheError(502, { code: "AI_INVALID_RESPONSE", error: "The AI service returned an invalid fact-check." });
    }
  });
}
