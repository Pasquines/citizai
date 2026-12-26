// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { InterfaceLanguageProvider } from "@/lib/interface-language";
import { AUTH_LANGUAGE_STORAGE_KEY, browserLanguage, readAuthLanguage, useAuthLanguage } from "./auth-language";

function LanguageProbe() {
  return <span>{useAuthLanguage()}</span>;
}

const setBrowserLanguages = (languages: string[]) =>
  Object.defineProperty(window.navigator, "languages", { value: languages, configurable: true });

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  setBrowserLanguages(["en-US", "en"]);
});

describe("first visit, before any choice", () => {
  it("follows a Spanish browser", () => {
    setBrowserLanguages(["es-PR", "en-US"]);
    expect(browserLanguage()).toBe("es");
    expect(readAuthLanguage()).toBe("es");
  });
  it("uses the first language the menus offer", () => {
    setBrowserLanguages(["fr-FR", "en-GB", "es"]);
    expect(browserLanguage()).toBe("en");
  });
  it("keeps a saved choice over the browser", () => {
    setBrowserLanguages(["es-PR"]);
    window.localStorage.setItem(AUTH_LANGUAGE_STORAGE_KEY, "en");
    expect(readAuthLanguage()).toBe("en");
  });
});

describe("authentication language bridge", () => {
  it("remembers an explicit profile language for authentication", async () => {
    render(
      <InterfaceLanguageProvider language="es">
        <LanguageProbe />
      </InterfaceLanguageProvider>,
    );

    expect(await screen.findByText("es")).toBeTruthy();
    expect(window.localStorage.getItem(AUTH_LANGUAGE_STORAGE_KEY)).toBe("es");
  });

  it("does not overwrite a remembered language while the profile is still loading", async () => {
    window.localStorage.setItem(AUTH_LANGUAGE_STORAGE_KEY, "es");
    render(
      <InterfaceLanguageProvider>
        <LanguageProbe />
      </InterfaceLanguageProvider>,
    );

    expect(await screen.findByText("es")).toBeTruthy();
    expect(window.localStorage.getItem(AUTH_LANGUAGE_STORAGE_KEY)).toBe("es");
  });
});
