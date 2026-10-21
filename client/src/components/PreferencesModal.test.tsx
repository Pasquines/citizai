// @vitest-environment jsdom
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import PreferencesModal from "./PreferencesModal";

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
  it("allows location and interest edits without requiring a newsroom preference", () => {
    show();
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
