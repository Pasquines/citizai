// @vitest-environment node
import { describe, expect, it } from "vitest";
import express from "express";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import type { NewsSource } from "./news-feeds";
import { creditsPage, libraries, placeCredits, registerCredits, site } from "./credits";
import { renderPage } from "./public-pages";

const source = (name: string, url: string, jurisdiction: string, type = "News Organization"): NewsSource =>
  ({ id: name, name, url, jurisdiction, type, language: "en", description: "" });
const sources = [
  source("Samoa News", "https://www.samoanews.com/rss.xml", "American Samoa"),
  source("District Department of Transportation", "https://ddot.dc.gov/rss.xml", "District of Columbia", "Government"),
  source("WAMU", "https://wamu.org/feed/", "District of Columbia"),
  source("Pasquines", "https://pasquines.us/feed/", "US Territories"),
  source("El Cuido", "https://www.youtube.com/feeds/videos.xml?channel_id=UCRd2wdH_qYrpFUUWOGe8yPQ", "Puerto Rico"),
];

describe("credits", () => {
  it("links each newsroom to its own site", () => {
    expect(site("https://wamu.org/feed/")).toBe("https://wamu.org/");
    expect(site("https://www.youtube.com/feeds/videos.xml?channel_id=UCx")).toBe("https://www.youtube.com/channel/UCx");
    expect(site("https://anchor.fm/s/13f70324/podcast/rss")).toBe("https://anchor.fm/s/13f70324/podcast/rss");
  });

  it("groups sources by place and type, from the sheet, the place configs and the civic calendar", () => {
    const places = placeCredits(sources, new Date("2026-12-30T12:00:00Z"));
    const dc = places.find(p => p.key === "dc")!;
    expect(dc.groups.map(g => g.type)).toEqual(["news", "government", "legislature", "calendars", "dates", "comments", "courts", "weather"]);
    expect(dc.groups.find(g => g.type === "news")!.links).toEqual([{ name: "WAMU", url: "https://wamu.org/" }]);
    expect(dc.groups.find(g => g.type === "government")!.links[0].name).toBe("District Department of Transportation");
    expect(dc.groups.find(g => g.type === "calendars")!.links[0].url).toBe("https://www.open-dc.gov/public-bodies/meetings");
    expect(dc.groups.find(g => g.type === "dates")!.links.some(l => l.items?.includes("DC Emancipation Day"))).toBe(true);
    const va = places.find(p => p.key === "va")!;
    expect(va.groups.find(g => g.type === "legislature")!.links.map(l => l.name)).toEqual(["Virginia General Assembly", "Open States"]);
    expect(places.find(p => p.key === "us-territories")!.groups[0].links[0].name).toBe("Pasquines");
    expect(places.find(p => p.key === "pr")!.groups[0].links[0].url).toBe("https://www.youtube.com/channel/UCRd2wdH_qYrpFUUWOGe8yPQ");
  });

  it("lists the open-source libraries with their licenses", () => {
    const root = mkdtempSync(path.join(tmpdir(), "credits-"));
    writeFileSync(path.join(root, "package.json"), JSON.stringify({ dependencies: { "left-pad": "^1.3.0" }, devDependencies: { vitest: "^4.0.0" } }));
    mkdirSync(path.join(root, "node_modules", "left-pad"), { recursive: true });
    writeFileSync(path.join(root, "node_modules", "left-pad", "package.json"), JSON.stringify({ version: "1.3.0", license: "WTFPL", repository: { url: "git+https://github.com/stevemao/left-pad.git" } }));
    expect(libraries(root)).toEqual({
      app: [{ name: "left-pad", version: "1.3.0", license: "WTFPL", url: "https://github.com/stevemao/left-pad" }],
      build: [{ name: "vitest", version: "4.0.0", license: "See package", url: "https://www.npmjs.com/package/vitest" }],
    });
    const real = libraries();
    expect(real.app.find(l => l.name === "express")).toMatchObject({ license: "MIT" });
  });

  it("renders in English and Spanish and serves both addresses", async () => {
    const page = renderPage(creditsPage("es", placeCredits(sources), { app: [], build: [] }));
    expect(page).toContain("<h1>Créditos</h1>");
    expect(page).toContain('<link rel="alternate" hreflang="en" href="https://citiz.ai/credits" />');
    expect(page).toContain("Medios");
    const app = express();
    registerCredits(app, { sources: async () => sources });
    const server = app.listen(0);
    try {
      const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
      const en = await fetch(`${base}/credits`);
      expect(en.status).toBe(200);
      const html = await en.text();
      expect(html).toContain("Open-source software");
      expect(html).toContain('href="https://wamu.org/"');
      expect((await fetch(`${base}/es/credits`)).status).toBe(200);
    } finally {
      server.close();
    }
  });
});
