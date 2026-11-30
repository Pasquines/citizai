// @vitest-environment jsdom
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import PreferencesModal from "./PreferencesModal";
import FeedsModal from "./FeedsModal";
import { InterfaceLanguageProvider } from "@/lib/interface-language";

afterEach(cleanup);
beforeAll(() => {
  vi.stubGlobal("matchMedia", vi.fn((media: string) => ({
    matches: false, media, onchange: null,
    addListener: vi.fn(), removeListener: vi.fn(),
    addEventListener: vi.fn(), removeEventListener: vi.fn(), dispatchEvent: vi.fn(),
  })));
  vi.stubGlobal("ResizeObserver", class {
    observe() {}
    unobserve() {}
    disconnect() {}
  });
});
afterAll(() => vi.unstubAllGlobals());
const preferences = { language: "en", location: "Austin, Texas", interests: ["Housing"], sources: [] };
function show(overrides = {}) {
  return render(<PreferencesModal isOpen onClose={vi.fn()} preferences={{ ...preferences, ...overrides }} />);
}
describe("basic profile preference validation", () => {
  it("shows Spanish profile labels without changing stored interest values", () => {
    render(<InterfaceLanguageProvider language="es"><PreferencesModal isOpen onClose={vi.fn()}
      preferences={{ ...preferences, language: "es" }} /></InterfaceLanguageProvider>);
    expect(screen.getByRole("heading", { name: "Configuración" })).toBeTruthy();
    expect(screen.getByText("Ubicación")).toBeTruthy();
    expect(screen.getByText("Vivienda")).toBeTruthy();
    expect(screen.queryByText("Topics of interest")).toBeNull();
    expect(screen.getByTestId("checkbox-pref-interest-housing").getAttribute("data-state")).toBe("checked");
    expect(screen.getByTestId("button-preferences-save").textContent).toContain("Guardar cambios");
  });
  it("shows Spanish feed-setting labels without translating feed identifiers", () => {
    render(<InterfaceLanguageProvider language="es"><FeedsModal isOpen onClose={vi.fn()}
      onSave={vi.fn()} selectedFeedTypes={["my-representatives"]} /></InterfaceLanguageProvider>);
    expect(screen.getByText("Personaliza tus fuentes")).toBeTruthy();
    expect(screen.getByText("Mis representantes")).toBeTruthy();
    expect(screen.queryByText("My Representatives")).toBeNull();
    expect(screen.getByTestId("checkbox-my-representatives").getAttribute("data-state")).toBe("checked");
  });
  it("allows location and interest edits without requiring a newsroom preference", () => {
    show();
    expect(screen.getByText("Topics of interest")).toBeTruthy();
    expect(screen.queryByText("Temas de interés")).toBeNull();
    expect((screen.getByTestId("button-preferences-save") as HTMLButtonElement).disabled).toBe(false);
  });
  it("still requires a location", () => {
    show({ location: " " });
    expect((screen.getByTestId("button-preferences-save") as HTMLButtonElement).disabled).toBe(true);
  });
  it("still requires an interest", () => {
    show({ interests: [] });
    expect((screen.getByTestId("button-preferences-save") as HTMLButtonElement).disabled).toBe(true);
  });
});
