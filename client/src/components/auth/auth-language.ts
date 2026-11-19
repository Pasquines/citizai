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
