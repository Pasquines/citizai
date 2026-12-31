// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import express from "express";
import type { BillRecord } from "@shared/legislation";
import { buildPage, clearPublicPageCache, publicSitemapPaths, registerPublicPages, renderPage, sitemapDocument, type PublicEvent, type PublicPageDeps } from "./public-pages";

const now = new Date("2026-12-30T15:00:00Z");
const day = (ymd: string) => new Date(`${ymd}T00:00:00Z`);
const dcMeeting = (n: number): PublicEvent => ({
  id: `opendc-${n}`, title: `Board of Zoning Adjustment meeting ${n}`, type: "Government Meeting", jurisdiction: "dc",
  date: day(`2027-01-0${n}`), time: "9:30 AM", location: "441 4th Street NW, Room 220 South",
  description: "Public body: Board of Zoning Adjustment. From the DC Office of Open Government's meeting calendar.",
  startsAt: `2027-01-0${n}T09:30:00-05:00`, endsAt: `2027-01-0${n}T16:00:00-05:00`, publicBody: "Board of Zoning Adjustment",
  url: `https://www.open-dc.gov/meeting/${n}`,
});
const guamSession: PublicEvent = {
  id: "starter-2027-01-11-gu-guam-legislature-regular-session-convenes", title: "Guam Legislature: regular session convenes", type: "Government Meeting",
  jurisdiction: "gu", date: day("2027-01-11"), url: "https://guamlegislature.gov/", description: "Short.",
};
const vaForum: PublicEvent = {
  id: "vatownhall-abc", title: "Public comment closes: Cosmetology Compact Amendment", type: "Deadline", jurisdiction: "va", date: day("2027-01-27"),
  description: "Board: Board for Barbers and Cosmetology.", url: "https://townhall.virginia.gov/L/comments.cfm?stageid=1",
  forum: { id: "stageid=1", kind: "Regulatory action", board: "Board for Barbers and Cosmetology", chapter: "18 VAC 41 - 20", chapterTitle: "Barbering and Cosmetology Regulations",
    subject: "Cosmetology Compact Amendment", stage: "Final", closes: "2027-01-27", url: "https://townhall.virginia.gov/L/comments.cfm?stageid=1" },
};
const bill = (over: Partial<BillRecord> = {}): BillRecord => ({
  id: "us:119:hr:1234", jurisdiction: "us", billNumber: "H.R. 1234", title: "A bill to improve public meeting notices", status: "Introduced",
  sponsor: "Rep. Example", sponsorRegion: null, summary: "", introduced: "2026-03-02", lastAction: "Referred to the Committee on Oversight.",
  url: "https://www.congress.gov/bill/119th-congress/house-bill/1234", sourceUrl: "https://www.congress.gov/bill/119th-congress/house-bill/1234",
  fetchedAt: "2026-12-29T10:00:00.000Z", sourceUpdatedAt: null, ...over,
});
const longSummary = "This bill requires agencies to post public meeting notices at least seven days ahead, with the agenda, location and how to comment.";

function deps(over: Partial<PublicPageDeps> = {}): PublicPageDeps {
  return {
    now: () => now,
    events: () => [dcMeeting(4), dcMeeting(5), dcMeeting(6), guamSession, vaForum],
    bills: async code => code === "us" ? [bill(), bill({ id: "us:119:hr:9", billNumber: "H.R. 9", summary: longSummary })] : [],
    bill: async id => [bill(), bill({ id: "us:119:hr:9", billNumber: "H.R. 9", summary: longSummary })].find(b => b.id === id) ?? null,
    news: async code => code === "dc" ? [{ title: "Council votes on budget", source: "WAMU", url: "https://wamu.org/story/1", publishedAt: now }] : [],
    ...over,
  };
}
const html = async (lang: "en" | "es", path: string, d = deps()) => {
  const page = await buildPage(lang, path.split("/").filter(Boolean), d);
  return page ? { page, html: renderPage(page) } : null;
};

afterEach(() => clearPublicPageCache());

describe("public place pages", () => {
  it("renders a place in English and Spanish with hreflang, canonical and the page language", async () => {
    const en = (await html("en", "/dc"))!;
    expect(en.html).toContain('<html lang="en">');
    expect(en.html).toContain('<link rel="canonical" href="https://citiz.ai/dc" />');
    expect(en.html).toContain('<link rel="alternate" hreflang="es" href="https://citiz.ai/es/dc" />');
    expect(en.html).toContain('<link rel="alternate" hreflang="x-default" href="https://citiz.ai/dc" />');
    expect(en.html).toContain("Board of Zoning Adjustment meeting 4");
    const es = (await html("es", "/dc"))!;
    expect(es.html).toContain('<html lang="es">');
    expect(es.html).toContain('<link rel="canonical" href="https://citiz.ai/es/dc" />');
    expect(es.html).toContain("Reuniones públicas");
    expect(es.html).toContain('href="/es/dc/meetings/opendc-4"');
  });

  it("shows news as headline, newsroom and link only", async () => {
    const { html: page } = (await html("en", "/dc"))!;
    expect(page).toContain('<a href="https://wamu.org/story/1" rel="noopener">Council votes on budget</a><span class="meta">WAMU</span>');
  });

  it("keeps thin pages out of search", async () => {
    expect((await html("en", "/dc/meetings"))!.page.noindex).toBe(false);
    const guam = (await html("en", "/guam/meetings"))!;
    expect(guam.page.noindex).toBe(true);
    expect(guam.html).toContain('<meta name="robots" content="noindex, follow" />');
    expect(guam.html).not.toContain('rel="canonical"');
    expect((await html("en", "/guam/meetings/" + guamSession.id))!.page.noindex).toBe(true);
    expect((await html("en", "/united-states/bills/119:hr:1234"))!.page.noindex).toBe(true);
    expect((await html("en", "/united-states/bills/119:hr:9"))!.page.noindex).toBe(false);
  });

  it("marks meetings up as schema.org Events with the posted times", async () => {
    const { html: page } = (await html("en", "/dc/meetings/opendc-4"))!;
    const data = [...page.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map(m => JSON.parse(m[1]));
    const event = data.find(d => d["@type"] === "Event");
    expect(event).toMatchObject({ name: "Board of Zoning Adjustment meeting 4", startDate: "2027-01-04T09:30:00-05:00", endDate: "2027-01-04T16:00:00-05:00",
      location: { "@type": "Place", name: "441 4th Street NW, Room 220 South" }, organizer: { name: "Board of Zoning Adjustment" }, sameAs: "https://www.open-dc.gov/meeting/4" });
    expect(data.find(d => d["@type"] === "BreadcrumbList").itemListElement).toHaveLength(5);
    expect(page).toContain("OFFICIAL SOURCE");
  });

  it("marks bills and regulations up as schema.org Legislation", async () => {
    const billPage = (await html("es", "/united-states/bills/119:hr:9"))!.html;
    expect(billPage).toContain('"@type":"Legislation"');
    expect(billPage).toContain('"legislationIdentifier":"H.R. 9"');
    expect(billPage).toContain('"sameAs":"https://www.congress.gov/bill/119th-congress/house-bill/1234"');
    expect(billPage).toContain("Resumen del registro oficial");
    const forum = (await html("en", "/virginia/comment-periods/vatownhall-abc"))!.html;
    expect(forum).toContain('"legislationIdentifier":"18 VAC 41 - 20"');
    expect(forum).toContain("Comments close");
    expect(forum).toContain("COMMENT ON THE OFFICIAL SITE");
  });

  it("answers 404 for items that aren't listed and leaves other paths to the app", async () => {
    expect((await html("en", "/dc/meetings/nope"))!.page.status).toBe(404);
    expect((await html("en", "/virginia/bills/2026:HB1"))!.page.status).toBe(404);
    expect(await html("en", "/about")).toBeNull();
    expect(await html("en", "/dc/elections")).toBeNull();
  });

  it("escapes text from sources", async () => {
    const d = deps({ events: () => [{ ...dcMeeting(4), title: '<script>alert("x")</script>' }] });
    const page = (await html("en", "/dc/meetings/opendc-4", d))!.html;
    expect(page).not.toContain("<script>alert");
    expect(page).toContain("&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;");
  });

  it("lists only indexable pages in the sitemap, each with its Spanish alternate", async () => {
    const paths = await publicSitemapPaths(deps());
    expect(paths).toContain("/dc");
    expect(paths).toContain("/dc/meetings");
    expect(paths).toContain("/dc/meetings/opendc-4");
    expect(paths).toContain("/united-states/bills/119:hr:9");
    expect(paths).not.toContain("/united-states/bills/119:hr:1234");
    expect(paths).not.toContain("/guam/meetings");
    expect(paths).toContain("/virginia/comment-periods/vatownhall-abc");
    const doc = sitemapDocument(["/dc"], "2026-12-30");
    expect(doc).toContain('<url><loc>https://citiz.ai/es/dc</loc><lastmod>2026-12-30</lastmod><xhtml:link rel="alternate" hreflang="en" href="https://citiz.ai/dc"/>');
    expect(doc).toContain("<loc>https://citiz.ai/about</loc>");
  });

  it("serves pages over HTTP from a cache and falls through for other paths", async () => {
    const bills = vi.fn(async () => [] as BillRecord[]);
    const app = express();
    registerPublicPages(app, deps({ bills }));
    app.use((_req, res) => res.status(418).send("app"));
    const server = app.listen(0);
    try {
      const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
      const first = await fetch(`${base}/dc`);
      expect(first.status).toBe(200);
      expect(first.headers.get("content-type")).toContain("text/html");
      expect(first.headers.get("cache-control")).toBe("public, max-age=600");
      await fetch(`${base}/dc`);
      expect(bills).toHaveBeenCalledTimes(1);
      expect((await fetch(`${base}/es/dc/meetings`)).status).toBe(200);
      expect((await fetch(`${base}/about`)).status).toBe(418);
      expect((await fetch(`${base}/dc/meetings/missing`)).status).toBe(404);
      const sitemap = await (await fetch(`${base}/sitemap.xml`)).text();
      expect(sitemap).toContain("https://citiz.ai/es/dc/meetings");
    } finally {
      server.close();
    }
  });
});

describe("an official calendar Citizai couldn't read", () => {
  const unreachable = { unreachableMeetings: (code: string) => code === "dc" ? { name: "open-dc.gov", url: "https://www.open-dc.gov/public-bodies/meetings" } : null };
  it("isn't reported as having no meetings; the page links to it instead", async () => {
    const empty = deps({ events: () => [], ...unreachable });
    const list = (await html("en", "/dc/meetings", empty))!.html;
    expect(list).toContain("Citizai couldn't reach open-dc.gov to read upcoming meetings.");
    expect(list).toContain('href="https://www.open-dc.gov/public-bodies/meetings"');
    expect(list).not.toContain("doesn't list any upcoming public meetings");
    expect((await html("es", "/dc", empty))!.html).toContain("Citizai no pudo leer las próximas reuniones en open-dc.gov.");
  });
  it("leaves other places and readable calendars as they were", async () => {
    expect((await html("en", "/guam/meetings", deps({ events: () => [], ...unreachable })))!.html).toContain("doesn't list any upcoming public meetings");
    expect((await html("en", "/dc/meetings", deps({ events: () => [] })))!.html).toContain("doesn't list any upcoming public meetings");
  });
});
