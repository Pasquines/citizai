import { useLayoutEffect, useEffect, type CSSProperties } from "react";
import { flushSync } from "react-dom";
import { useLocation } from "wouter";
import { useBrowserLocation, useSearch, type BrowserLocationHook } from "wouter/use-browser-location";
import { useMotionPreference } from "@/components/motion/MotionProvider";

type Transition = {
  finished: Promise<void>;
  ready: Promise<void>;
  skipTransition(): void;
};
type TransitionDocument = Document & {
  startViewTransition?: (update: () => void) => Transition;
};
const scrollPositions = new Map<string, number>();
const enteredLists = new Set<string>();
let activeTransition: Transition | undefined;
let pendingNavigation: "push" | "replace" | "pop" | undefined;
let previousUrl = "";
let lastScroll = 0;
const contentElement = () => document.querySelector<HTMLElement>("[data-motion-page], main:not(:has([data-motion-page]))");

export function motionIsReduced() {
  return document.documentElement.dataset.reduceMotion !== "false"
    || (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);
}

/** Token values are resolved at use time, including theme/accessibility overrides. */
export function motionTokens() {
  const style = getComputedStyle(document.documentElement);
  const milliseconds = (name: string, fallback: number) => {
    const value = style.getPropertyValue(name).trim();
    const amount = parseFloat(value);
    return Number.isFinite(amount) ? amount * (value.endsWith("ms") ? 1 : 1000) : fallback;
  };
  return {
    duration: milliseconds("--motion-duration-section", 250),
    route: milliseconds("--motion-duration-route", 420),
    ease: style.getPropertyValue("--motion-ease").trim() || "cubic-bezier(0.2, 0, 0, 1)",
    stagger: milliseconds("--motion-duration-fast", 160) / 8,
  };
}

export function animatePageEntrance() {
  const main = contentElement();
  if (!main?.animate || motionIsReduced()) return;
  const { ease } = motionTokens();
  // Same quiet fade-and-rise as the native page transition, for browsers without it.
  main.animate([
    { opacity: 0, transform: "translateY(6px)" },
    { opacity: 1, transform: "none" },
  ], { duration: 260, easing: ease });
}

/** A failed/unsupported browser animation must never prevent navigation. */
/** The first-load intro plays once per visit; any navigation ends it. */
export function endIntro() {
  delete document.documentElement.dataset.intro;
}

export function transitionNavigation(commit: () => void) {
  endIntro();
  activeTransition?.skipTransition();
  const start = (document as TransitionDocument).startViewTransition;
  if (!start || motionIsReduced() || document.visibilityState === "hidden") {
    commit();
    return;
  }
  let committed = false;
  const once = () => {
    if (committed) return;
    committed = true;
    flushSync(commit);
  };
  try {
    document.documentElement.dataset.pageTransition = "native";
    const transition = start.call(document, once);
    activeTransition = transition;
    transition.ready.catch(() => animatePageEntrance());
    transition.finished.catch(() => {}).finally(() => {
      if (activeTransition !== transition) return;
      activeTransition = undefined;
      delete document.documentElement.dataset.pageTransition;
    });
  } catch {
    delete document.documentElement.dataset.pageTransition;
    once();
    animatePageEntrance();
  }
}

export const useMotionLocation: BrowserLocationHook = (options) => {
  const [path, navigate] = useBrowserLocation(options);
  return [path, (to, settings) => {
    const target = new URL(to, window.location.href);
    if (target.href === window.location.href || target.origin !== window.location.origin) {
      navigate(to, settings);
      return;
    }
    scrollPositions.set(window.location.href, window.scrollY);
    pendingNavigation = settings?.replace ? "replace" : "push";
    transitionNavigation(() => navigate(to, settings));
  }];
};

function firstLoadEntrance(url: string, restoring: boolean) {
  if (enteredLists.has(url)) return () => {};
  const main = contentElement();
  if (!main) return () => {};
  if (restoring || motionIsReduced()) {
    enteredLists.add(url);
    return () => {};
  }
  let observer: MutationObserver | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const animations: Animation[] = [];
  const stop = () => { observer?.disconnect(); clearTimeout(timer); };
  const enter = () => {
    const list = main.matches("[data-motion-list]") ? main
      : Array.from(main.querySelectorAll("[data-motion-list]:not([hidden])")).find(element => element.childElementCount > 0);
    const cards = list?.querySelectorAll(":scope > .shadcn-card, [data-motion-item]");
    const rows = list ? Array.from(cards?.length ? cards : list.children)
      .filter(child => child instanceof HTMLElement) : [];
    if (!rows.length) return;
    enteredLists.add(url);
    stop();
    if (motionIsReduced()) return;
    const { duration, ease, stagger } = motionTokens();
    rows.slice(0, 6).forEach((row, index) => {
      if (!(row instanceof HTMLElement) || !row.animate) return;
      animations.push(row.animate([
        { opacity: 0.72, transform: "translateY(4px)" },
        { opacity: 1, transform: "translateY(0)" },
      ], { duration, delay: index * stagger, easing: ease, fill: "backwards" }));
    });
  };
  enter();
  if (!enteredLists.has(url)) {
    observer = new MutationObserver(enter);
    observer.observe(main, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-motion-list"] });
    timer = setTimeout(stop, 8000);
  }
  return () => { stop(); animations.forEach(animation => animation.cancel()); };
}

/** Browser Back uses the same content-only fallback and restores saved positions. */
export function PageMotionController() {
  const [path] = useLocation();
  const search = useSearch();
  const { reduced, ready } = useMotionPreference();

  // First load: pages without hand-marked intro items still get one.
  useLayoutEffect(() => {
    if (document.documentElement.dataset.intro === "play") markIntro();
  }, []);

  useEffect(() => {
    const original = history.scrollRestoration;
    history.scrollRestoration = "manual";
    const scroll = () => { lastScroll = window.scrollY; };
    const pop = () => {
      if (previousUrl) scrollPositions.set(previousUrl, lastScroll);
      pendingNavigation = "pop";
    };
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("popstate", pop, true);
    return () => {
      history.scrollRestoration = original;
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("popstate", pop, true);
    };
  }, []);

  useLayoutEffect(() => {
    if (reduced) {
      activeTransition?.skipTransition();
      // Cancel decorative WAAPI entrances immediately, not structural positioning.
      document.querySelectorAll("main, [data-motion-page], [data-motion-list] > *").forEach(element => {
        element.getAnimations().forEach(animation => animation.cancel());
      });
    }
  }, [reduced]);

  useLayoutEffect(() => {
    const url = window.location.href;
    const changed = previousUrl && previousUrl !== url;
    const kind = pendingNavigation;
    pendingNavigation = undefined;
    previousUrl = url;
    let resize: ResizeObserver | undefined;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    const main = contentElement();
    if (changed) {
      // Every page arrival plays the page's intro (headline, lede, actions).
      playIntro(1600);
      const target = kind === "pop" ? scrollPositions.get(url) ?? 0
        : kind === "replace" ? window.scrollY : 0;
      const hash = window.location.hash;
      let hashTarget: HTMLElement | null = null;
      try { hashTarget = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null; } catch { /* Invalid fragment. */ }
      if (hashTarget) hashTarget.scrollIntoView({ behavior: "instant" });
      else {
        window.scrollTo({ top: target, behavior: "instant" });
        // Restoring a list can precede its cached/network data. Retry as it grows,
        // but stop as soon as the visitor starts scrolling or using a key.
        if (target > window.scrollY && main) {
          resize = new ResizeObserver(() => window.scrollTo({ top: target, behavior: "instant" }));
          resize.observe(main);
          timeout = setTimeout(() => resize?.disconnect(), 2000);
        }
      }
      lastScroll = window.scrollY;
      if (main && kind !== "pop") {
        if (!main.hasAttribute("tabindex")) main.tabIndex = -1;
        main.focus({ preventScroll: true });
      }
      if (document.documentElement.dataset.pageTransition !== "native") animatePageEntrance();
    }
    const cancelRestore = () => resize?.disconnect();
    window.addEventListener("wheel", cancelRestore, { passive: true });
    window.addEventListener("touchstart", cancelRestore, { passive: true });
    window.addEventListener("keydown", cancelRestore);
    // Parent provider layout effects establish the root accessibility attribute
    // before this microtask, still before paint. Never start from a stale value.
    let disposed = false;
    let stopList = () => {};
    queueMicrotask(() => {
      if (!disposed && ready) stopList = firstLoadEntrance(url, kind === "pop");
    });
    return () => {
      disposed = true;
      stopList();
      resize?.disconnect();
      clearTimeout(timeout);
      window.removeEventListener("wheel", cancelRestore);
      window.removeEventListener("touchstart", cancelRestore);
      window.removeEventListener("keydown", cancelRestore);
    };
  }, [path, search, reduced, ready]);
  return null;
}

/** Props for a first-load intro item; `order` staggers items 80ms apart. */
export function introItem(order = 0, kind: "rise" | "fade" = "rise") {
  return {
    "data-intro": kind === "fade" ? "fade" : "",
    style: { "--intro-i": order } as CSSProperties,
  };
}

/** Language changes cross-fade the whole page (header included), like a page change. */
export function transitionLanguage(commit: () => void) {
  const start = (document as TransitionDocument).startViewTransition;
  if (!start || motionIsReduced() || document.visibilityState === "hidden") { commit(); return; }
  const html = document.documentElement;
  html.dataset.languageTransition = "true";
  try {
    const transition = start.call(document, () => flushSync(commit));
    transition.finished.catch(() => {}).finally(() => { delete html.dataset.languageTransition; });
  } catch {
    delete html.dataset.languageTransition;
    commit();
  }
}

/** Replays the intro (e.g. when the home page first appears after signing in). */
/**
 * Every page gets an intro without hand-marking: if a page's main area has no
 * [data-intro] items, its first visible blocks (headings, text, cards, sections)
 * are marked in reading order so they rise in one after another.
 */
export function markIntro(root: ParentNode = document) {
  const main = root.querySelector<HTMLElement>("main");
  if (!main || main.querySelector("[data-intro]")) return;
  const limit = window.innerHeight * 1.1;
  const picked: HTMLElement[] = [];
  const candidates = main.querySelectorAll<HTMLElement>("h1, h2, h3, p, section, article, ul, ol, form, [class*='card'], [data-testid]");
  for (const el of candidates) {
    if (picked.length >= 8) break;
    if (picked.some(parent => parent.contains(el))) continue;
    const box = el.getBoundingClientRect();
    if (box.height === 0 || box.top > limit) continue;
    picked.push(el);
  }
  picked.forEach((el, index) => {
    el.setAttribute("data-intro", "");
    el.style.setProperty("--intro-i", String(index));
  });
}

export function playIntro(durationMs = 2500) {
  if (motionIsReduced()) return;
  markIntro();
  const html = document.documentElement;
  // Restart cleanly if an intro is still running (quick clicks between pages).
  if (html.dataset.intro === "play") { delete html.dataset.intro; void html.offsetWidth; }
  html.dataset.intro = "play";
  window.setTimeout(() => { if (html.dataset.intro === "play") delete html.dataset.intro; }, durationMs);
}
