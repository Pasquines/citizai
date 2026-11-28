/**
 * Reproducible marketing captures, not an application route or auth bypass.
 * Uses the existing guarded Clerk test identity. Never persists auth state.
 * Only browser-local demo preferences/calendar events are supplied; no writes
 * or paid-AI requests reach the application. All news remains public source data.
 */
import { chromium, type Locator, type Page } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { signInDevelopmentTestUser } from "./clerk-session";
import { assertDevelopmentTestAccess } from "./dev-only";

assertDevelopmentTestAccess();
const rawDir = "generated-artifacts/about-captures";
const outputDir = "client/public/images/about";
await mkdir(rawDir, { recursive: true });
await mkdir(outputDir, { recursive: true });
const browser = await chromium.launch({
  executablePath: "/repl/tools/bin/chromium",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
const context = await browser.newContext({
  viewport: { width: 1440, height: 1100 },
  deviceScaleFactor: 2, colorScheme: "light", reducedMotion: "reduce",
});
let language: "en" | "es" = "en";
let blockedWrites = 0;
await context.addInitScript(() => {
  localStorage.setItem("citizai-ui-theme", "light");
  sessionStorage.setItem("lastRssFetch", String(Date.now()));
});
await context.route("**/api/**", async route => {
  const request = route.request();
  const path = new URL(request.url()).pathname;
  if (!["GET", "HEAD"].includes(request.method())) {
    blockedWrites++;
    return route.abort("blockedbyclient");
  }
  if (path.startsWith("/api/user/preferences/")) {
    return route.fulfill({ json: {
      id: path.split("/").pop(), userId: path.split("/").pop(),
      onboardingComplete: true, reduceMotion: true,
      language, location: "Washington, DC", interests: ["Housing"],
      sources: [], emailNotifications: false, pushNotifications: false,
    } });
  }
  if (path === "/api/civic-events") {
    return route.fulfill({ json: [
      ["community meeting", "reunión comunitaria", "Community Meeting", "2027-01-12"],
      ["civic workshop", "taller cívico", "Other", "2027-01-16"],
      ["reading group", "grupo de lectura", "Other", "2027-01-20"],
    ].map(([en, es, type, date], index) => ({
      id: `about-demo-${index}`, userId: null, isSystem: false,
      title: language === "es" ? `Ejemplo: ${es}` : `Demo: ${en}`,
      description: language === "es" ? "Solo un ejemplo. No hay un evento real programado." : "Example only. No actual event is scheduled.",
      date, time: "6:00 PM",
      location: language === "es" ? "Centro comunitario (ejemplo)" : "Community center (demo)",
      type, url: null,
    })) });
  }
  return route.continue();
});

async function capture(page: Page, name: string, locator?: Locator) {
  await page.evaluate(() => document.fonts.ready);
  let png: Buffer;
  if (name === "feed") {
    const feed = page.getByTestId("tabs-feed");
    await feed.evaluate(el => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 120));
    const bounds = await feed.boundingBox();
    if (!bounds || bounds.y < 75) throw new Error("Feed capture would include the account header.");
    png = await page.screenshot({
      clip: { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.width * 0.625 },
      animations: "disabled",
    });
  } else {
    png = locator ? await locator.screenshot({ animations: "disabled" })
      : await page.screenshot({ animations: "disabled" });
  }
  const path = `${rawDir}/${name}-${language}.png`;
  await writeFile(path, png);
  for (const width of [720, 1440]) {
    execFileSync("convert", [path, "-resize", `${width}x${width * .625}`,
      "-background", "#ffffff", "-gravity", "center", "-extent", `${width}x${width * .625}`,
      "-strip", "-quality", "88", `${outputDir}/${name}-${language}-${width}.webp`]);
  }
  console.log(`Captured ${name} (${language}) with no account header or saved user data.`);
}

try {
  const page = await context.newPage();
  const { baseURL } = await signInDevelopmentTestUser(page);
  for (const selected of ["en", "es"] as const) {
    language = selected;
    await page.setViewportSize({ width: 1440, height: 1100 });
    await page.evaluate(lang => localStorage.setItem("citizai-interface-language", lang), language);
    await page.goto(baseURL);
    await page.getByTestId("tabs-feed").waitFor({ timeout: 30000 });
    await page.getByTestId("tab-discover").click();
    await page.locator('[data-testid^="button-read-later-"]').first().waitFor({ timeout: 30000 });
    // A real client-side search selects public civic coverage for the capture.
    // Neither the article records nor their feed ordering is modified.
    await page.getByTestId("input-feed-search").fill("GEC");
    await page.locator('[data-testid^="button-read-later-"]').first().waitFor();
    await capture(page, "feed");
    await page.getByTestId("button-bill-search").first().click();
    const modal = page.getByTestId("modal-bill-search");
    await modal.waitFor();
    await capture(page, "bills", modal);
    await page.keyboard.press("Escape");
    await page.setViewportSize({ width: 1000, height: 625 });
    await page.goto(`${baseURL}/calendar`);
    await page.getByText(language === "es" ? "Ejemplo: reunión comunitaria" : "Demo: community meeting", { exact: true }).waitFor();
    await capture(page, "calendar");
  }
  console.log(`Six sanitized screens captured. Blocked application writes: ${blockedWrites}. No AI endpoints called.`);
} finally {
  await context.close();
  await browser.close();
}
