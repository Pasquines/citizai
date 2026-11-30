import { useEffect, useState } from "react";

export type AuthLanguage = "en" | "es";

export const AUTH_LANGUAGE_STORAGE_KEY = "citizai-interface-language";
const AUTH_LANGUAGE_EVENT = "citizai:interface-language-change";

export function normalizeAuthLanguage(language?: string | null): AuthLanguage {
  return language === "es" ? "es" : "en";
}

export function rememberAuthLanguage(language?: string | null): void {
  if (language !== "en" && language !== "es") return;
  try {
    window.localStorage.setItem(AUTH_LANGUAGE_STORAGE_KEY, language);
    window.dispatchEvent(new Event(AUTH_LANGUAGE_EVENT));
  } catch {
    // Storage may be unavailable in restricted browser contexts.
  }
}

export function readAuthLanguage(): AuthLanguage {
  try {
    return normalizeAuthLanguage(window.localStorage.getItem(AUTH_LANGUAGE_STORAGE_KEY));
  } catch {
    return "en";
  }
}

export function useAuthLanguage(): AuthLanguage {
  const [language, setLanguage] = useState<AuthLanguage>(readAuthLanguage);

  useEffect(() => {
    const refresh = () => setLanguage(readAuthLanguage());
    window.addEventListener(AUTH_LANGUAGE_EVENT, refresh);
    window.addEventListener("storage", refresh);
    refresh();
    return () => {
      window.removeEventListener(AUTH_LANGUAGE_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  return language;
}

/** Reading language chosen before sign-in (en, es, sm, ch). Menus stay EN/ES. */
export const READING_LANGUAGE_STORAGE_KEY = "citizai-reading-language";
export function rememberReadingLanguage(code: string): void {
  try {
    window.localStorage.setItem(READING_LANGUAGE_STORAGE_KEY, code);
    window.dispatchEvent(new Event(AUTH_LANGUAGE_EVENT));
  } catch { /* Storage may be unavailable. */ }
  rememberAuthLanguage(code === "es" ? "es" : "en");
}
export function readReadingLanguage(): string {
  try {
    const stored = window.localStorage.getItem(READING_LANGUAGE_STORAGE_KEY);
    if (stored) return stored;
  } catch { /* Storage may be unavailable. */ }
  return readAuthLanguage();
}
export function useReadingLanguage(): string {
  const interfaceLanguage = useAuthLanguage();
  const [reading, setReading] = useState<string>(readReadingLanguage);
  useEffect(() => { setReading(readReadingLanguage()); }, [interfaceLanguage]);
  useEffect(() => {
    const refresh = () => setReading(readReadingLanguage());
    window.addEventListener(AUTH_LANGUAGE_EVENT, refresh);
    return () => window.removeEventListener(AUTH_LANGUAGE_EVENT, refresh);
  }, []);
  return reading;
}
