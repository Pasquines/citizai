// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionProvider, VISITOR_MOTION_KEY } from "./MotionProvider";
import { ReduceMotionControl } from "./ReduceMotionControl";
import { rememberAuthLanguage } from "@/components/auth/auth-language";

const mocks = vi.hoisted(() => ({
  auth: { isLoaded: true, user: null as null | { id: string; externalId?: string } },
  request: vi.fn(),
}));
vi.mock("@clerk/react", () => ({ useUser: () => mocks.auth }));
vi.mock("@/lib/queryClient", () => ({ apiRequest: mocks.request }));

let media: MediaQueryList;
let deviceListeners: Set<() => void>;
let accounts: Map<string, boolean>;
let failSave = false;
function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
  const app = <QueryClientProvider client={client}><MotionProvider><ReduceMotionControl /></MotionProvider></QueryClientProvider>;
  return { ...render(app), client, app };
}
const toggle = () => screen.getByRole("switch", { name: /Reduce motion|Reducir movimiento/ });
const reduced = () => document.documentElement.dataset.reduceMotion;

beforeEach(() => {
  localStorage.clear();
  rememberAuthLanguage("en");
  mocks.auth = { isLoaded: true, user: null };
  deviceListeners = new Set();
  media = {
    matches: false, media: "(prefers-reduced-motion: reduce)", onchange: null,
    addEventListener: (_type: string, listener: () => void) => deviceListeners.add(listener),
    removeEventListener: (_type: string, listener: () => void) => deviceListeners.delete(listener),
    addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn(),
  } as unknown as MediaQueryList;
  vi.stubGlobal("matchMedia", () => media);
  accounts = new Map([["test-alpha", false], ["test-beta", false]]);
  failSave = false;
  mocks.request.mockReset().mockImplementation(async (method, url, payload) => {
    const id = url.split("/").at(-1);
    if (method === "PUT") {
      if (failSave) throw new Error("Offline");
      accounts.set(id, payload.reduceMotion);
    }
    return { json: async () => ({ id, reduceMotion: accounts.get(id) ?? false }) };
  });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("accessible motion preference", () => {
  it("persists a visitor choice without making an API call", () => {
    const view = show();
    expect(reduced()).toBe("false");
    fireEvent.click(toggle());
    expect(reduced()).toBe("true");
    expect(localStorage.getItem(VISITOR_MOTION_KEY)).toBe("true");
    view.unmount();
    show();
    expect(toggle().getAttribute("aria-checked")).toBe("true");
    expect(mocks.request).not.toHaveBeenCalled();
  });

  it("always gives the device priority, even when the saved toggle is off", () => {
    Object.defineProperty(media, "matches", { value: true, writable: true });
    show();
    expect(toggle().getAttribute("aria-checked")).toBe("false");
    expect(reduced()).toBe("true");
    act(() => {
      Object.defineProperty(media, "matches", { value: false, writable: true });
      deviceListeners.forEach(listener => listener());
    });
    expect(reduced()).toBe("false");
  });

  it("keeps the manual choice on when the device preference changes", () => {
    show();
    fireEvent.click(toggle());
    act(() => {
      Object.defineProperty(media, "matches", { value: true, writable: true });
      deviceListeners.forEach(listener => listener());
      Object.defineProperty(media, "matches", { value: false, writable: true });
      deviceListeners.forEach(listener => listener());
    });
    expect(reduced()).toBe("true");
  });

  it("saves to the signed-in account and restores it on a new visit", async () => {
    mocks.auth.user = { id: "test-alpha" };
    const view = show();
    await waitFor(() => expect(toggle().getAttribute("aria-checked")).toBe("false"));
    fireEvent.click(toggle());
    await waitFor(() => expect(accounts.get("test-alpha")).toBe(true));
    expect(mocks.request).toHaveBeenCalledWith("PUT", "/api/user/preferences/test-alpha", { reduceMotion: true });
    view.unmount();
    show();
    await waitFor(() => expect(toggle().getAttribute("aria-checked")).toBe("true"));
    expect(reduced()).toBe("true");
  });

  it("does not share one account's preference with another account", async () => {
    mocks.auth.user = { id: "test-alpha" };
    accounts.set("test-alpha", true);
    const view = show();
    await waitFor(() => expect(mocks.request).toHaveBeenCalledWith("GET", "/api/user/preferences/test-alpha"));
    mocks.auth.user = { id: "test-beta" };
    view.rerender(view.app);
    // Force a parent render with a new element after changing the mocked identity.
    view.rerender(<QueryClientProvider client={view.client}><MotionProvider><ReduceMotionControl /></MotionProvider></QueryClientProvider>);
    await waitFor(() => expect(toggle().getAttribute("aria-checked")).toBe("false"));
    expect(reduced()).toBe("false");
  });

  it("does not treat a failed save as success and keeps motion reduced", async () => {
    mocks.auth.user = { id: "test-alpha" };
    show();
    await waitFor(() => expect(toggle().getAttribute("aria-checked")).toBe("false"));
    failSave = true;
    fireEvent.click(toggle());
    await screen.findByRole("alert");
    expect(accounts.get("test-alpha")).toBe(false);
    expect(reduced()).toBe("true");
    failSave = false;
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(accounts.get("test-alpha")).toBe(true));
    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
  });

  it("shows bilingual labels and device guidance", () => {
    rememberAuthLanguage("es");
    Object.defineProperty(media, "matches", { value: true });
    show();
    expect(screen.getByRole("switch", { name: "Reducir movimiento" })).toBeTruthy();
    expect(screen.getByText(/Tu dispositivo ya solicita/)).toBeTruthy();
    expect(screen.queryByText("Reduce motion")).toBeNull();
  });

  it("reports blocked visitor storage without ignoring the choice", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("Storage unavailable"); });
    show();
    fireEvent.click(toggle());
    expect(reduced()).toBe("true");
    expect(screen.getByRole("alert").textContent).toContain("this visit only");
  });
});
