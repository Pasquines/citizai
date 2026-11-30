import { describe, expect, it } from "vitest";
import { isMachineTranslatedLanguage, languageName, readingLanguages } from "./languages";

describe("reading languages", () => {
  it("offers English, Spanish, Samoan and Chamorro", () => {
    expect(readingLanguages.map(language => language.code)).toEqual(["en", "es", "sm", "ch"]);
  });
  it("names languages for AI prompts and falls back to English", () => {
    expect(languageName("es")).toBe("Spanish");
    expect(languageName("sm")).toBe("Samoan");
    expect(languageName("ch")).toBe("Chamorro");
    expect(languageName("xx")).toBe("English");
    expect(languageName(undefined)).toBe("English");
  });
  it("marks Samoan and Chamorro as machine-translated only", () => {
    expect(isMachineTranslatedLanguage("sm")).toBe(true);
    expect(isMachineTranslatedLanguage("ch")).toBe(true);
    expect(isMachineTranslatedLanguage("es")).toBe(false);
    expect(isMachineTranslatedLanguage("en")).toBe(false);
  });
});
