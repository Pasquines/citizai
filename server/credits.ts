import type { Express } from "express";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { PLACES, placeForSheetName, type PlaceConfig } from "@shared/places";
import type { NewsSource } from "./news-feeds";
import { starterEvents } from "./civic-starter-events";
import { OPEN_DC_MEETINGS } from "./dc-public-meetings";
import { TOWN_HALL_FORUMS } from "./va-comment-forums";
import { esc, localPath, renderPage, type Lang, type Page } from "./public-pages";

// citiz.ai/credits: where Citizai's information comes from, by place and type, generated from the Sources
// sheet, the place configs (shared/places/) and the civic calendar, plus the open-source libraries Citizai
// is built with (read from package.json and each library's own package.json).

export type CreditLink = { name: string; url: string; note?: Record<Lang, string>; items?: string[] };
export type CreditGroup = { type: CreditType; links: CreditLink[] };
export type PlaceCredits = { key: string; name: Record<Lang, string>; groups: CreditGroup[] };
export type Library = { name: string; version: string; license: string; url: string };

const TYPES = ["news", "government", "legislature", "calendars", "dates", "comments", "courts", "weather"] as const;
export type CreditType = typeof TYPES[number];

const T = {
  en: {
    title: "Credits", intro: "Citizai brings together public information from these newsrooms, governments and services. Every item in the app links to where it came from.",
    jump: "Places", types: { news: "Newsrooms", government: "Government news", legislature: "Legislature and bills", calendars: "Official calendars", dates: "Civic dates and where they come from", comments: "Public comment periods", courts: "Court records", weather: "Weather" } as Record<CreditType, string>,
    software: "Open-source software", softwareIntro: "Citizai is open source under the MIT License. It's built with these open-source libraries, each under its own license.",
    app: "In the app", build: "To build and test", more: (n: number) => ` and ${n} more`,
  },
  es: {
    title: "Créditos", intro: "Citizai reúne información pública de estos medios, gobiernos y servicios. Cada elemento en la app enlaza a su origen.",
    jump: "Lugares", types: { news: "Medios", government: "Noticias del gobierno", legislature: "Legislatura y proyectos de ley", calendars: "Calendarios oficiales", dates: "Fechas cívicas y de dónde vienen", comments: "Periodos de comentarios públicos", courts: "Expedientes judiciales", weather: "Tiempo" } as Record<CreditType, string>,
    software: "Software de código abierto", softwareIntro: "Citizai es de código abierto bajo la licencia MIT. Está hecho con estas bibliotecas de código abierto, cada una con su propia licencia.",
    app: "En la app", build: "Para compilar y probar", more: (n: number) => ` y ${n} más`,
  },
} as const;

const OFFICIAL_RECORDS = { en: "bill records from the official site", es: "registros de proyectos de ley del sitio oficial" };
const IMPORTER_SOURCES: Partial<Record<PlaceConfig["legislature"]["importer"], CreditLink[]>> = {
  "open-states": [{ name: "Open States", url: "https://openstates.org/", note: OFFICIAL_RECORDS }],
  "puerto-rico": [{ name: "Open States", url: "https://openstates.org/", note: OFFICIAL_RECORDS }, { name: "SUTRA", url: "https://sutra.oslpr.org/" }],
  congress: [{ name: "Congress.gov API", url: "https://api.congress.gov/" }],
  "dc-lims": [{ name: "DC Council Legislative Information Management System", url: "https://lims.dccouncil.gov/" }],
};
const OFFICIAL_CALENDARS: Record<string, CreditLink> = {
  "open-dc": { name: "DC Office of Open Government: public body meetings", url: OPEN_DC_MEETINGS },
  "va-town-hall": { name: "Virginia Regulatory Town Hall: public comment forums", url: TOWN_HALL_FORUMS },
};

/** A newsroom's site, from its feed address. Feeds on shared hosts (podcast hosts, alerts) link to the feed itself,
 *  and YouTube channel feeds to the channel. */
const FEED_HOSTS = new Set(["www.google.com", "anchor.fm", "rss.beehiiv.com", "media.rss.com"]);
export function site(feed: string) {
  try {
    const url = new URL(feed);
    const channel = url.hostname === "www.youtube.com" || url.hostname === "youtube.com" ? url.searchParams.get("channel_id") : null;
    if (channel) return `https://www.youtube.com/channel/${channel}`;
    return FEED_HOSTS.has(url.hostname) ? feed : url.origin + "/";
  } catch { return feed; }
}
const byName = (a: CreditLink, b: CreditLink) => a.name.localeCompare(b.name);

/** Sources by place, then by type. Places without anything to show are left out. */
export function placeCredits(sources: NewsSource[], now = new Date()): PlaceCredits[] {
  const dates = starterEvents(now);
  const places: PlaceCredits[] = PLACES.map(place => {
    const mine = sources.filter(s => placeForSheetName(s.jurisdiction) === place.code);
    const sheet = (type: string) => mine.filter(s => (s.type ?? "News Organization").toLowerCase() === type.toLowerCase())
      .map(s => ({ name: s.name, url: site(s.url) })).sort(byName);
    const cited = new Map<string, string[]>();
    for (const event of dates.filter(e => e.jurisdiction === place.code && e.url)) cited.set(event.url!, [...new Set([...(cited.get(event.url!) ?? []), event.title])]);
    const groups: Record<CreditType, CreditLink[]> = {
      news: sheet("News Organization"),
      government: sheet("Government"),
      legislature: [{ name: place.legislature.name, url: place.legislature.url }, ...(IMPORTER_SOURCES[place.legislature.importer] ?? [])],
      calendars: ("official" in place.calendar ? place.calendar.official : []).map(id => OFFICIAL_CALENDARS[id]).filter(Boolean),
      dates: [...cited].map(([url, titles]) => ({ name: url.replace(/^https?:\/\/(www\.)?/, "").split("/")[0], url, items: titles })).sort(byName),
      comments: place.federalRegister ? [{ name: "Federal Register", url: "https://www.federalregister.gov/", note: { en: `documents open for comment that name ${place.federalRegister}`, es: `documentos abiertos a comentarios que mencionan ${place.federalRegister}` } }] : [],
      courts: place.courts ? [{ name: "CourtListener (Free Law Project)", url: "https://www.courtlistener.com/" }] : [],
      weather: place.weather ? [{ name: "National Weather Service", url: "https://www.weather.gov/" }, { name: "Open-Meteo geocoding", url: "https://open-meteo.com/", note: { en: "finds towns for current weather", es: "encuentra pueblos y ciudades para el tiempo actual" } }] : [],
    };
    return { key: place.code, name: place.name, groups: TYPES.map(type => ({ type, links: groups[type] })).filter(g => g.links.length) };
  });
  // Sheet rows for areas that aren't one place ("US Territories"), under their own heading.
  const others = new Map<string, NewsSource[]>();
  for (const s of sources) if (s.jurisdiction && !placeForSheetName(s.jurisdiction)) others.set(s.jurisdiction, [...(others.get(s.jurisdiction) ?? []), s]);
  for (const [name, list] of others) {
    const links = (type: string) => list.filter(s => (s.type ?? "News Organization").toLowerCase() === type.toLowerCase()).map(s => ({ name: s.name, url: site(s.url) })).sort(byName);
    places.push({ key: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"), name: { en: name, es: name },
      groups: [{ type: "news" as const, links: links("News Organization") }, { type: "government" as const, links: links("Government") }].filter(g => g.links.length) });
  }
  return places.filter(p => p.groups.length);
}

/** The open-source libraries Citizai depends on, with each one's license and home page. */
export function libraries(root = process.cwd()): { app: Library[]; build: Library[] } {
  let pkg: { dependencies?: Record<string, string>; devDependencies?: Record<string, string> } = {};
  try { pkg = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8")); } catch { return { app: [], build: [] }; }
  const read = (deps: Record<string, string> = {}) => Object.keys(deps).sort().map(name => {
    const file = path.join(root, "node_modules", name, "package.json");
    let meta: { version?: string; license?: string | { type?: string }; homepage?: string; repository?: string | { url?: string } } = {};
    try { if (existsSync(file)) meta = JSON.parse(readFileSync(file, "utf8")); } catch { /* listed without details */ }
    const license = typeof meta.license === "string" ? meta.license : meta.license?.type ?? "See package";
    const repo = typeof meta.repository === "string" ? meta.repository : meta.repository?.url;
    const repoUrl = repo?.replace(/^git\+/, "").replace(/^git:\/\//, "https://").replace(/\.git$/, "");
    const homepage = [meta.homepage, repoUrl].find(u => u && /^https:\/\//.test(u));
    return { name, version: meta.version ?? deps[name].replace(/^[^\d]*/, ""), license, url: homepage ?? `https://www.npmjs.com/package/${name}` };
  });
  return { app: read(pkg.dependencies), build: read(pkg.devDependencies) };
}

export function creditsPage(lang: Lang, places: PlaceCredits[], libs: { app: Library[]; build: Library[] }): Page {
  const t = T[lang];
  const shown = (items: string[]) => items.length > 6 ? `${items.slice(0, 6).join("; ")}${t.more(items.length - 6)}` : items.join("; ");
  const meta = (l: CreditLink) => l.items?.length ? shown(l.items) : l.note?.[lang];
  const link = (l: CreditLink) => `<li><a href="${esc(l.url)}" rel="noopener">${esc(l.name)}</a>${meta(l) ? `<span class="meta">${esc(meta(l))}</span>` : ""}</li>`;
  const lib = (l: Library) => `<li><a href="${esc(l.url)}" rel="noopener">${esc(l.name)}</a> <span class="meta">${esc(l.version)} · ${esc(l.license)}</span></li>`;
  const body = [
    `<h1>${esc(t.title)}</h1><p class="lede">${esc(t.intro)}</p>`,
    `<nav aria-label="${esc(t.jump)}"><p class="note">${places.map(p => `<a href="#${esc(p.key)}">${esc(p.name[lang])}</a>`).join(" · ")} · <a href="#software">${esc(t.software)}</a></p></nav>`,
    ...places.map(p => `<section aria-labelledby="${esc(p.key)}"><h2 id="${esc(p.key)}">${esc(p.name[lang])}</h2>${p.groups.map(g =>
      `<h3>${esc(t.types[g.type])}</h3><ul class="items">${g.links.map(link).join("")}</ul>`).join("")}</section>`),
    `<section aria-labelledby="software"><h2 id="software">${esc(t.software)}</h2><p>${esc(t.softwareIntro)}</p>`,
    `<h3>${esc(t.app)}</h3><ul class="items">${libs.app.map(lib).join("")}</ul>`,
    `<h3>${esc(t.build)}</h3><ul class="items">${libs.build.map(lib).join("")}</ul></section>`,
  ].join("\n");
  return { status: 200, lang, path: "/credits", noindex: false, title: t.title, description: t.intro, crumbs: [["Citizai", "/"], [t.title, "/credits"]], body };
}

export function registerCredits(app: Express, deps: { sources: () => Promise<NewsSource[]>; root?: string }) {
  let libs: ReturnType<typeof libraries> | null = null;
  const cache = new Map<Lang, { at: number; html: string }>();
  const handler = (lang: Lang) => async (_req: import("express").Request, res: import("express").Response) => {
    const hit = cache.get(lang);
    if (!hit || Date.now() - hit.at > 60 * 60 * 1000) {
      const sources = await deps.sources().catch(() => [] as NewsSource[]);
      libs ??= libraries(deps.root);
      cache.set(lang, { at: Date.now(), html: renderPage(creditsPage(lang, placeCredits(sources), libs)) });
    }
    res.type("text/html; charset=utf-8").set("Cache-Control", "public, max-age=3600").send(cache.get(lang)!.html);
  };
  app.get("/credits", handler("en"));
  app.get("/es/credits", handler("es"));
}
