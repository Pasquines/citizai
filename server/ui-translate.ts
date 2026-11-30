import type { Express, Request } from "express";
import { z } from "zod";
import { sql } from "drizzle-orm";
import { contentHash } from "./shared-ai-cache";

// Translates interface text (menus, headings, page copy) for languages that
// have no hand-written interface yet: Samoan and Chamorro. Each string is
// translated once and stored in the shared AI cache table, so every visitor
// after the first gets it instantly and at no AI cost.
export const UI_LANGUAGES = { sm: "Samoan", ch: "Chamorro" } as const;
type UiLanguage = keyof typeof UI_LANGUAGES;
const MAX_STRINGS = 120;
const MAX_LENGTH = 600;

const inputSchema = z.object({
  lang: z.enum(["sm", "ch"]),
  strings: z.array(z.string().min(1).max(MAX_LENGTH)).min(1).max(MAX_STRINGS),
});

export interface UiTranslationStore {
  read(keys: string[]): Promise<Map<string, string>>;
  write(entries: Array<{ key: string; lang: string; hash: string; text: string }>): Promise<void>;
}

const keyFor = (lang: string, text: string) => contentHash(["ui-translate", lang, text]);

export class DatabaseUiTranslationStore implements UiTranslationStore {
  async read(keys: string[]) {
    const { db } = await import("./db");
    const result = await db.execute(sql`SELECT cache_key, payload FROM shared_ai_outputs
      WHERE cache_key IN (${sql.join(keys.map(key => sql`${key}`), sql`, `)}) AND payload IS NOT NULL`);
    return new Map(result.rows.flatMap(row => typeof (row.payload as { text?: unknown })?.text === "string"
      ? [[String(row.cache_key), (row.payload as { text: string }).text]] : []));
  }
  async write(entries: Array<{ key: string; lang: string; hash: string; text: string }>) {
    const { db } = await import("./db");
    for (const entry of entries) {
      await db.execute(sql`INSERT INTO shared_ai_outputs (cache_key, scope, entity_key, content_hash, language, payload)
        VALUES (${entry.key}, 'ui-translate', 'interface', ${entry.hash}, ${entry.lang}, ${JSON.stringify({ text: entry.text })}::jsonb)
        ON CONFLICT (cache_key) DO NOTHING`);
    }
  }
}

export type Translator = (lang: UiLanguage, strings: string[]) => Promise<string[]>;

export async function translateUiStrings(lang: UiLanguage, strings: string[], store: UiTranslationStore, translate: Translator) {
  const unique = [...new Set(strings)];
  const keys = new Map(unique.map(text => [text, keyFor(lang, text)]));
  const memo = new Map<string, string>();
  const cached = await store.read([...keys.values()]);
  for (const text of unique) {
    const hit = cached.get(keys.get(text)!);
    if (hit) memo.set(text, hit);
  }
  const missing = unique.filter(text => !memo.has(text));
  if (missing.length) {
    const translated = await translate(lang, missing);
    {
      const entries = missing.flatMap((text, index) => {
        const value = translated[index]?.trim();
        if (!value) return [];
        memo.set(text, value);
        return [{ key: keys.get(text)!, lang, hash: contentHash(text), text: value }];
      });
      await store.write(entries);
    }
  }
  return Object.fromEntries(unique.filter(text => memo.has(text)).map(text => [text, memo.get(text)!]));
}

// Small per-IP limit so the public endpoint can't be used as a free translator.
const hits = new Map<string, { count: number; reset: number }>();
function limited(req: Request) {
  const ip = req.ip ?? "unknown";
  const now = Date.now();
  const entry = hits.get(ip);
  if (!entry || entry.reset < now) { hits.set(ip, { count: 1, reset: now + 60_000 }); return false; }
  entry.count += 1;
  return entry.count > 40;
}

export function registerUiTranslateRoutes(app: Express, translate: Translator, store: UiTranslationStore = new DatabaseUiTranslationStore()) {
  app.post("/api/ui-translate", async (req, res) => {
    const input = inputSchema.safeParse(req.body);
    if (!input.success) return res.status(400).json({ error: "Send a supported language and up to 120 short strings." });
    if (limited(req)) return res.status(429).json({ error: "Too many translation requests. Try again in a minute." });
    try {
      return res.json({ lang: input.data.lang, translations: await translateUiStrings(input.data.lang, input.data.strings, store, translate) });
    } catch (error) {
      console.error("[ui-translate]", error);
      return res.status(502).json({ error: "Translation is unavailable right now.", translations: {} });
    }
  });
}

export function geminiUiTranslator(generate: (prompt: string) => Promise<string | undefined>): Translator {
  return async (lang, strings) => {
    const prompt = `You translate the interface of Citizai, a civic information website, from English to ${UI_LANGUAGES[lang]}.
Return ONLY a JSON object whose keys are the exact English strings below and whose values are their translations.
Rules: keep it natural and short, like website menus and labels; keep names unchanged (Citizai, Pasquines, Opsin, Trello, GitHub, Open States, Clerk); keep numbers, dates, URLs, email addresses and punctuation; do not add notes.
${JSON.stringify(strings)}`;
    const raw = (await generate(prompt)) ?? "";
    const json = raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1);
    const parsed = JSON.parse(json) as Record<string, unknown>;
    // Matched by key, so a skipped or reordered item can't shift the others.
    return strings.map(text => typeof parsed[text] === "string" ? String(parsed[text]) : "");
  };
}
