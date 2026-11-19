// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { InterfaceLanguageProvider } from "@/lib/interface-language";
import { AUTH_LANGUAGE_STORAGE_KEY, useAuthLanguage } from "./auth-language";

function LanguageProbe() {
  return <span>{useAuthLanguage()}</span>;
}

afterEach(() => {
  cleanup();
  window.localStorage.clear();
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
