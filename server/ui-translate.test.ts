import { describe, expect, it, vi } from "vitest";
import { translateUiStrings, geminiUiTranslator, type UiTranslationStore } from "./ui-translate";

function memoryStore(): UiTranslationStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    async read(keys) { return new Map(keys.filter(k => data.has(k)).map(k => [k, data.get(k)!])); },
    async write(entries) { for (const e of entries) data.set(e.key, e.text); },
  };
}

describe("interface translation", () => {
  it("translates once, then serves from the cache", async () => {
    const store = memoryStore();
    const translate = vi.fn(async (_lang: "sm" | "ch", strings: string[]) => strings.map(s => `sm:${s}`));
    const first = await translateUiStrings("sm", ["About", "Partners", "About"], store, translate);
    expect(first).toEqual({ About: "sm:About", Partners: "sm:Partners" });
    expect(translate).toHaveBeenCalledTimes(1);
    expect(translate.mock.calls[0][1]).toEqual(["About", "Partners"]);
    const second = await translateUiStrings("sm", ["About", "Get involved"], store, translate);
    expect(second).toEqual({ About: "sm:About", "Get involved": "sm:Get involved" });
    expect(translate.mock.calls[1][1]).toEqual(["Get involved"]);
  });
  it("keeps languages separate", async () => {
    const store = memoryStore();
    await translateUiStrings("sm", ["About"], store, async (_l, s) => s.map(x => `sm:${x}`));
    const ch = await translateUiStrings("ch", ["About"], store, async (_l, s) => s.map(x => `ch:${x}`));
    expect(ch).toEqual({ About: "ch:About" });
  });
  it("matches the model's answers by key and leaves gaps empty", async () => {
    const translator = geminiUiTranslator(async () => 'Here: {"Partners": "Paaga", "About": "Fa\\u0027amatalaga"}');
    expect(await translator("sm", ["About", "Partners", "Sign in"])).toEqual(["Fa'amatalaga", "Paaga", ""]);
  });
});
