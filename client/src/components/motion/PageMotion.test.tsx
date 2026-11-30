// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { animatePageEntrance, motionIsReduced, motionTokens, transitionNavigation } from "@/lib/page-motion";

beforeEach(() => {
  document.documentElement.dataset.reduceMotion = "false";
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
});
afterEach(async () => {
  await Promise.resolve();
  delete (document as any).startViewTransition;
  document.documentElement.style.removeProperty("--motion-duration-route");
  document.body.replaceChildren();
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
    const start = vi.fn();
    (document as any).startViewTransition = start;
    const commit = vi.fn();
    transitionNavigation(commit);
    expect(start).not.toHaveBeenCalled();
    expect(commit).toHaveBeenCalledTimes(1);
  });
  it("uses the branded left-to-right fallback and resolves the route token at use time", () => {
    expect(motionTokens().route).toBe(420);
    document.documentElement.style.setProperty("--motion-duration-route", "480ms");
    const main = document.createElement("main");
    main.animate = vi.fn();
    document.body.append(main);
    animatePageEntrance();
    expect(main.animate).toHaveBeenCalledWith([
      { clipPath: "inset(0 100% 0 0)", opacity: 0.6 },
      { clipPath: "inset(0 0 0 0)", opacity: 1 },
    ], { duration: 480, easing: "cubic-bezier(0.2, 0, 0, 1)" });
  });
  it.each(["user", "device"])("disables fallback reveals for the %s reduced-motion preference", (preference) => {
    if (preference === "user") document.documentElement.dataset.reduceMotion = "true";
    else vi.stubGlobal("matchMedia", () => ({ matches: true }));
    const main = document.createElement("main");
    main.animate = vi.fn();
    document.body.append(main);
    animatePageEntrance();
    expect(main.animate).not.toHaveBeenCalled();
  });
});
