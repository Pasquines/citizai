// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { motionIsReduced, transitionNavigation } from "@/lib/page-motion";

beforeEach(() => {
  document.documentElement.dataset.reduceMotion = "false";
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
});
afterEach(async () => {
  await Promise.resolve();
  delete (document as any).startViewTransition;
  vi.unstubAllGlobals();
});

describe("safe native page transitions", () => {
  it("commits immediately when the browser has no View Transitions API", () => {
    const commit = vi.fn();
    transitionNavigation(commit);
    expect(commit).toHaveBeenCalledTimes(1);
  });
  it("uses the native API without committing twice", async () => {
    const commit = vi.fn();
    const start = vi.fn((update: () => void) => {
      update();
      update();
      return { ready: Promise.resolve(), finished: Promise.resolve(), skipTransition: vi.fn() };
    });
    (document as any).startViewTransition = start;
    transitionNavigation(commit);
    expect(start).toHaveBeenCalledTimes(1);
    expect(commit).toHaveBeenCalledTimes(1);
  });
  it("still navigates if starting a transition throws", () => {
    const commit = vi.fn();
    (document as any).startViewTransition = () => { throw new Error("Snapshots unavailable"); };
    transitionNavigation(commit);
    expect(commit).toHaveBeenCalledTimes(1);
  });
  it("skips native transitions for the explicit reduced-motion setting", () => {
    const start = vi.fn();
    (document as any).startViewTransition = start;
    document.documentElement.dataset.reduceMotion = "true";
    const commit = vi.fn();
    transitionNavigation(commit);
    expect(start).not.toHaveBeenCalled();
    expect(commit).toHaveBeenCalledTimes(1);
  });
  it("cannot override the operating-system preference", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    expect(motionIsReduced()).toBe(true);
  });
});
