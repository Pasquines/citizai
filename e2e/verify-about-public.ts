/** Read-only public-page visual checks; no sign-in, AI or data mutation. */
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import { assertDevelopmentTestAccess } from "./dev-only";

const baseURL = assertDevelopmentTestAccess();
const browser = await chromium.launch({
  executablePath: "/repl/tools/bin/chromium", headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
const output = "generated-artifacts/about-verification";
await mkdir(output, { recursive: true });
const results = [];
try {
  for (const theme of ["light", "dark"]) {
        const context = await browser.newContext({
          viewport: { width: 375, height: 1000 }, colorScheme: theme as "light" | "dark",
          reducedMotion: "reduce",
        });
        await context.addInitScript(({ theme }) => {
          localStorage.setItem("citizai-interface-language", "en");
          localStorage.setItem("citizai-ui-theme", theme);
        }, { theme });
        const page = await context.newPage();
        const errors: string[] = [];
        page.on("pageerror", error => errors.push(error.name));
        await page.route("**/api/**", route => route.abort("blockedbyclient"));
        await page.goto(`${baseURL}/about`, { waitUntil: "domcontentloaded" });
        await page.locator(".about-community-mobile").waitFor({ state: "attached" });
        await page.evaluate(() => document.fonts.ready);
        await page.keyboard.press("Tab");
        assert.equal(await page.locator(".about-skip").evaluate(el => el === document.activeElement), true);
        await page.keyboard.press("Enter");
        assert.equal(await page.locator("#about-main").evaluate(el => el === document.activeElement), true);
        for (const width of [375, 800, 1440]) {
          await page.setViewportSize({ width, height: 1000 });
          for (const language of ["en", "es"]) {
        await page.getByRole("button", { name: language.toUpperCase(), exact: true }).click();
        await page.waitForFunction(expected => document.documentElement.lang === expected, language);
        for (const image of await page.locator(".about-device-frame img").all()) {
          await image.scrollIntoViewIfNeeded();
          await image.evaluate(async el => { await (el as HTMLImageElement).decode(); });
        }
        const metrics = await page.evaluate(() => ({
          lang: document.querySelector(".about-page")?.getAttribute("lang"),
          dark: document.documentElement.classList.contains("dark"),
          overflow: document.documentElement.scrollWidth > innerWidth,
          images: [...document.querySelectorAll<HTMLImageElement>(".about-device-frame img")].map(img => img.naturalWidth),
          mobileFlow: getComputedStyle(document.querySelector(".about-flow-mobile")!).display !== "none",
          animation: getComputedStyle(document.querySelector(".about-flow-section")!).animationName,
          comparison: getComputedStyle(document.querySelector(".about-comparison")!).gridTemplateColumns.split(" ").length,
          focus: getComputedStyle(document.querySelector(".about-skip")!).outlineStyle,
        }));
        assert.equal(metrics.lang, language);
        assert.equal(metrics.dark, theme === "dark");
        assert.equal(metrics.overflow, false);
        assert.ok(metrics.images.every(value => value > 0));
        assert.equal(metrics.mobileFlow, width <= 760);
        assert.equal(metrics.animation, "none");
        assert.equal(metrics.comparison, width <= 760 ? 1 : 2);
        assert.deepEqual(errors, []);
        await page.evaluate(() => scrollTo(0, 0));
        if (width === 375 && language === "es" && theme === "dark") {
          await page.locator(".about-flow-section").screenshot({ path: `${output}/phone-spanish-dark-flow.png` });
          await page.locator(".about-community-section").screenshot({ path: `${output}/phone-spanish-dark-communities.png` });
        }
        results.push({ width, language, theme, ...metrics });
        console.log(`Passed ${width}px ${language} ${theme}`);
          }
        }
        await page.emulateMedia({ reducedMotion: "no-preference" });
        // Route motion now owns entrances; never snapshot invisible sections.
        assert.equal(await page.locator(".about-flow-section").evaluate(el => getComputedStyle(el).animationName), "none");
        await context.close();
      }
  await writeFile(`${output}/results.json`, JSON.stringify(results, null, 2));
  console.log(`${results.length} anonymous public-page combinations passed: language/theme, responsive flow, no overflow, loaded images, reduced motion and skip-link keyboard focus.`);
} finally {
  await browser.close();
}
