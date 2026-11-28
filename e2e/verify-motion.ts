/**
 * Development-only motion smoke checks. No stored sessions, screenshots of
 * signed-in accounts, paid AI requests, or civic-data mutations.
 * Only the owned test account's motion boolean is changed, then restored.
 */
import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";
import { assertDevelopmentTestAccess } from "./dev-only";
import { signInDevelopmentTestUser } from "./clerk-session";

const base = assertDevelopmentTestAccess();
const publicOnly = process.argv.includes("--public-only");
const browser = await chromium.launch({
  executablePath: "/repl/tools/bin/chromium",
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: "no-preference" });
await context.addInitScript(() => {
  localStorage.setItem("citizai-ui-theme", "light");
  sessionStorage.setItem("lastRssFetch", String(Date.now()));
  const state = { native: 0, fallback: 0, transparentSections: 0, marker: "same-document" };
  (window as any).__citizaiMotionCheck = state;
  const doc = document as any;
  const native = doc.startViewTransition?.bind(doc);
  if (native) doc.startViewTransition = (update: () => void) => {
    state.native++;
    return native(async () => {
      await update();
      state.transparentSections = [...document.querySelectorAll("main .about-reveal, main .reveal")]
        .filter(element => getComputedStyle(element).opacity === "0").length;
    });
  };
  const animate = Element.prototype.animate;
  Element.prototype.animate = function (...args) {
    if (this.matches("main, [data-motion-page]")) state.fallback++;
    return animate.apply(this, args);
  };
});
let ownedPath = "";
let ownOriginal: boolean | undefined;
let accountPage: import("@playwright/test").Page | undefined;
let writes = 0;
await context.route("**/api/**", route => {
  const request = route.request();
  const path = new URL(request.url()).pathname;
  if (["GET", "HEAD"].includes(request.method())) return route.continue();
  const body = request.postDataJSON();
  if (request.method() === "PUT" && path === ownedPath
      && Object.keys(body ?? {}).length === 1 && typeof body.reduceMotion === "boolean") {
    writes++;
    return route.continue();
  }
  return route.abort("blockedbyclient");
});

const page = await context.newPage();
const pageErrors: Error[] = [];
page.on("pageerror", error => pageErrors.push(error));
try {
  await page.goto(`${base}/about`);
  const control = page.getByTestId("toggle-reduce-motion");
  await expect(control).toBeEnabled({ timeout: 30000 });
  if (await control.getAttribute("aria-checked") === "true") await control.click();
  await page.waitForFunction(() => document.documentElement.dataset.reduceMotion === "false");
  const nativeSupported = await page.evaluate(() => typeof (document as any).startViewTransition === "function");
  const originalScroll = await page.evaluate(() => {
    window.scrollTo(0, 600);
    return window.scrollY;
  });
  await page.waitForTimeout(60);
  await page.locator('header a[href="/partners"]').evaluate(el => (el as HTMLElement).click());
  await expect(page).toHaveURL(`${base}/partners`);
  await page.waitForFunction(() => document.documentElement.dataset.pageTransition !== "native");
  if (nativeSupported) assert.ok(await page.evaluate(() => (window as any).__citizaiMotionCheck.native > 0));
  assert.equal(await page.evaluate(() => (window as any).__citizaiMotionCheck.transparentSections), 0);
  assert.equal(await page.evaluate(() => (window as any).__citizaiMotionCheck.marker), "same-document");
  assert.equal(await page.evaluate(() => window.scrollY), 0);
  assert.equal(await page.locator("header").evaluate(el => getComputedStyle(el).viewTransitionName), "none");
  await page.locator('a[href="/partners/newsrooms"]').click();
  await expect(page).toHaveURL(`${base}/partners/newsrooms`);
  await page.waitForFunction(() => document.documentElement.dataset.pageTransition !== "native");
  await page.goBack();
  await expect(page).toHaveURL(`${base}/partners`);
  await page.goBack();
  await expect(page).toHaveURL(`${base}/about`);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeCloseTo(originalScroll, 0);
  await control.click();
  await page.waitForFunction(() => document.documentElement.dataset.reduceMotion === "true");
  assert.equal(await control.locator("span").evaluate(el => getComputedStyle(el).transitionDuration), "0s");
  const before = await page.evaluate(() => (window as any).__citizaiMotionCheck.native);
  await page.locator('header a[href="/partners"]').evaluate(el => (el as HTMLElement).click());
  await expect(page).toHaveURL(`${base}/partners`);
  assert.equal(await page.evaluate(() => (window as any).__citizaiMotionCheck.native), before);
  await page.goto(`${base}/about`);
  await expect(control).toBeEnabled();
  await expect(control).toHaveAttribute("aria-checked", "true");
  await control.click();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForFunction(() => document.documentElement.dataset.reduceMotion === "true");
  await page.locator('header button[lang="es"]').click();
  await expect(page.getByRole("switch", { name: "Reducir movimiento" })).toBeVisible();
  await page.setViewportSize({ width: 375, height: 812 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.waitForFunction(() => document.documentElement.dataset.reduceMotion === "false");
  await page.evaluate(() => { (document as any).startViewTransition = undefined; });
  const fallbackBefore = await page.evaluate(() => (window as any).__citizaiMotionCheck.fallback);
  await page.locator('header a[href="/partners"]').evaluate(el => (el as HTMLElement).click());
  await expect(page).toHaveURL(`${base}/partners`);
  assert.ok(await page.evaluate(previous => (window as any).__citizaiMotionCheck.fallback > previous, fallbackBefore));
  console.log("Public native/fallback navigation, Back scroll, visitor persistence, EN/ES, phone layout and device priority passed.");

  // Supported Clerk test session, development keys and a separately owned user.
  if (!publicOnly) {
  accountPage = await context.newPage();
  const session = await signInDevelopmentTestUser(accountPage);
  ownedPath = `/api/user/preferences/${session.userId}`;
  const readPreference = () => accountPage!.evaluate(async path => {
    const response = await fetch(path, { credentials: "include" });
    if (!response.ok) throw new Error("Could not read the owned test preference");
    return (await response.json()).reduceMotion as boolean;
  }, ownedPath);
  ownOriginal = await readPreference();
  assert.equal(typeof ownOriginal, "boolean");
  await accountPage.goto(`${base}/about`);
  const accountControl = accountPage.getByTestId("toggle-reduce-motion");
  await expect(accountControl).toBeEnabled();
  await expect(accountControl).toHaveAttribute("aria-checked", String(ownOriginal));
  const saved = accountPage.waitForResponse(response => response.url().endsWith(ownedPath) && response.request().method() === "PUT");
  await accountControl.click();
  assert.equal((await saved).status(), 200);
  await expect.poll(readPreference).toBe(!ownOriginal);
  await accountPage.reload();
  await expect(accountControl).toBeEnabled();
  await expect(accountControl).toHaveAttribute("aria-checked", String(!ownOriginal));
  console.log("Owned development account preference saved through the real API and survived reload.");
  }
  assert.equal(pageErrors.length, 0, "Public navigation emitted a JavaScript error");
} finally {
  if (accountPage && ownedPath && typeof ownOriginal === "boolean") {
    const restored = await accountPage.evaluate(async ({ path, value }) => {
      const response = await fetch(path, {
        method: "PUT", credentials: "include", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reduceMotion: value }),
      });
      return response.ok;
    }, { path: ownedPath, value: ownOriginal });
    assert.ok(restored, "Restore the owned development account motion preference");
  }
  await context.close();
  await browser.close();
}
console.log(`Motion checks passed. ${writes} owned preference writes; no civic-data writes or paid AI calls.`);
