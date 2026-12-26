// Automated WCAG 2.2 AA check (axe-core) of Citizai's public pages, in light and dark mode,
// at desktop and phone widths. Run against a running app:
//   node scripts/a11y-audit.mjs http://localhost:5000
// Exits with 1 if axe finds violations. Automated checks catch only part of WCAG:
// keyboard use, screen reader flow and plain language still need a person.
import { chromium } from "@playwright/test";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const AXE = require.resolve("axe-core/axe.min.js");
const base = (process.argv[2] ?? "http://localhost:5000").replace(/\/$/, "");
const PAGES = ["/welcome", "/about", "/get-involved", "/privacy", "/terms", "/partners", "/partners/newsrooms",
  "/partners/governments", "/partners/civic-organizations", "/partners/developers", "/partners/funders"];
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const browser = await chromium.launch();
const found = new Map();
for (const colorScheme of ["light", "dark"]) {
  for (const width of [1280, 390]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme, reducedMotion: "reduce" });
    for (const path of PAGES) {
      const page = await context.newPage();
      await page.goto(base + path, { waitUntil: "networkidle", timeout: 30000 }).catch(() => {});
      await page.addScriptTag({ path: AXE });
      const violations = await page.evaluate(async tags => (await window.axe.run(document, { runOnly: { type: "tag", values: tags } })).violations
        .map(v => ({ id: v.id, impact: v.impact, help: v.help, targets: v.nodes.slice(0, 3).map(n => n.target.join(" ")) })), TAGS);
      for (const v of violations) {
        const entry = found.get(v.id) ?? { ...v, where: [] };
        entry.where.push(`${path} (${colorScheme}, ${width}px)`);
        found.set(v.id, entry);
      }
      await page.close();
    }
    await context.close();
  }
}
await browser.close();

if (found.size === 0) {
  console.log(`No WCAG violations found on ${PAGES.length} pages (light and dark, desktop and phone).`);
} else {
  for (const v of found.values()) {
    console.log(`\n${v.id} (${v.impact}): ${v.help}\n  on ${v.where.slice(0, 6).join(", ")}${v.where.length > 6 ? ` and ${v.where.length - 6} more` : ""}\n  e.g. ${v.targets.join(" | ")}`);
  }
  process.exitCode = 1;
}
