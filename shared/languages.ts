/**
 * Languages a person can choose for reading Citizai. The app's menus are in
 * English and Spanish; Samoan and Chamorro cover stories (Google Translate links)
 * and AI answers, which are machine translations and may contain errors.
 */
export const readingLanguages = [
  { code: "en", name: "English", nativeName: "English", interface: true },
  { code: "es", name: "Spanish", nativeName: "Español", interface: true },
  { code: "sm", name: "Samoan", nativeName: "Gagana Sāmoa", interface: false },
  { code: "ch", name: "Chamorro", nativeName: "Fino' CHamoru", interface: false },
] as const;

export type ReadingLanguage = typeof readingLanguages[number]["code"];

/** English name used in AI prompts. Unknown codes fall back to English. */
export function languageName(code: string | null | undefined): string {
  return readingLanguages.find(language => language.code === code)?.name ?? "English";
}

/** True for languages where only machine translation is available (no translated menus). */
export function isMachineTranslatedLanguage(code: string | null | undefined): boolean {
  const language = readingLanguages.find(entry => entry.code === code);
  return !!language && !language.interface;
}
