import type { Express, NextFunction, Request, Response } from "express";
import type { BillRecord, Jurisdiction } from "@shared/legislation";
import { SITE_URL, publicPaths } from "@shared/seo";
import { starterEvents } from "./civic-starter-events";
import { officialEvents } from "./official-events";
import type { VaForum } from "./va-comment-forums";

// Public pages for search engines and link sharing: each place, its public meetings, bills and
// public comment periods, in English and Spanish. Rendered on the server from what Citizai has
// already stored (the sourced civic calendar, the official calendars it reads and the legislative
// records importers save). Nothing here calls AI: a bill's summary is the one its official record
// carries. News shows only each story's headline, newsroom and link. Pages are cached for a few
// minutes, and pages with little on them are kept out of search (noindex) and out of the sitemap.

export { PUBLIC_PLACES, type Lang, type PublicPlace } from "@shared/places";
import { PUBLIC_PLACES, type Lang, type PublicPlace } from "@shared/places";

export type NewsItem = { title: string; source: string; url: string; publishedAt: Date | string | null };
export type PublicPageDeps = {
  bills: (code: Jurisdiction) => Promise<BillRecord[]>;
  bill: (id: string) => Promise<BillRecord | null>;
  news: (code: Jurisdiction) => Promise<NewsItem[]>;
  events?: (now: Date) => PublicEvent[];
  now?: () => Date;
  /** The official meeting calendar Citizai couldn't read for a place, so its list doesn't claim there are no meetings. */
  unreachableMeetings?: (code: Jurisdiction) => { name: string; url: string } | null;
};

export type PublicEvent = {
  id: string; title: string; description?: string | null; date: Date; time?: string | null; location?: string | null;
  type: string; url?: string | null; jurisdiction?: string | null;
  startsAt?: string; endsAt?: string | null; publicBody?: string | null; forum?: VaForum;
};

const SECTIONS = ["meetings", "bills", "comment-periods"] as const;
type Section = typeof SECTIONS[number];

const T = {
  en: {
    places: "Places", placesTitle: "Civic information by place", placesIntro: "Public meetings, bills and public comment periods Citizai follows, by place. Each item links to its official source.",
    placeTitle: (p: string) => `${p}: public meetings, bills and comment periods`,
    placeIntro: (p: string) => `What Citizai follows for ${p}: upcoming public meetings, recent bills, open public comment periods and local news. Each item links to its official source or the newsroom that published it.`,
    meetings: "Public meetings", bills: "Bills", "comment-periods": "Public comment periods", news: "Local news",
    sectionTitle: (s: string, p: string) => `${s} in ${p}`,
    sectionIntro: {
      meetings: (p: string) => `Upcoming public meetings and legislative sessions for ${p}, from official calendars and the laws that set session dates.`,
      bills: (p: string) => `Recent bills for ${p}, as their official legislative records list them.`,
      "comment-periods": (p: string) => `Open public comment periods for ${p}: when each one closes and where to comment.`,
    },
    none: {
      meetings: (p: string) => `Citizai doesn't list any upcoming public meetings for ${p} right now.`,
      bills: (p: string) => `Citizai doesn't have bills for ${p} yet.`,
      "comment-periods": (p: string) => `Citizai doesn't list any open public comment periods for ${p} right now.`,
      news: (p: string) => `No recent local news for ${p}.`,
    },
    unreachable: (source: string) => `Citizai couldn't reach ${source} to read upcoming meetings. See them on the official calendar.`,
    seeAll: (n: number) => `SEE ALL ${n}`,
    officialSource: "OFFICIAL SOURCE", commentHere: "COMMENT ON THE OFFICIAL SITE", openCitizai: "OPEN CITIZAI",
    when: "When", where: "Where", body: "Public body", closes: "Comments close", board: "Board", regulation: "Regulation", stage: "Stage", kind: "Type",
    status: "Status", sponsor: "Sponsor", introduced: "Introduced", lastAction: "Last action", summary: "Summary from the official record", checked: "Last checked",
    fromSource: "From the official source. Titles and descriptions appear as the source publishes them.",
    confirm: "Informational. Confirm dates and details with the official source.",
    newsNote: "Headlines from the newsrooms Citizai follows. Each links to the newsroom's own site.",
    footer: "Citizai is free and open source, by Pasquines and Opsin. No AI wrote this page.",
    about: "About", privacy: "Privacy", terms: "Terms", feeds: "Open feeds", code: "Code", credits: "Credits",
    other: "Español", otherLang: "es", skip: "Skip to content", breadcrumb: "Breadcrumb", home: "Citizai",
    notFound: "Page not found", notFoundText: "This item isn't listed anymore. It may have passed or been removed from its source.",
    locale: "en-US", ogLocale: "en_US",
  },
  es: {
    places: "Lugares", placesTitle: "Información cívica por lugar", placesIntro: "Reuniones públicas, proyectos de ley y periodos de comentarios públicos que Citizai sigue, por lugar. Cada elemento enlaza a su fuente oficial.",
    placeTitle: (p: string) => `${p}: reuniones públicas, proyectos de ley y periodos de comentarios`,
    placeIntro: (p: string) => `Lo que Citizai sigue para ${p}: próximas reuniones públicas, proyectos de ley recientes, periodos de comentarios públicos abiertos y noticias locales. Cada elemento enlaza a su fuente oficial o al medio que lo publicó.`,
    meetings: "Reuniones públicas", bills: "Proyectos de ley", "comment-periods": "Periodos de comentarios públicos", news: "Noticias locales",
    sectionTitle: (s: string, p: string) => `${s} en ${p}`,
    sectionIntro: {
      meetings: (p: string) => `Próximas reuniones públicas y sesiones legislativas de ${p}, de calendarios oficiales y de las leyes que fijan las fechas de sesión.`,
      bills: (p: string) => `Proyectos de ley recientes de ${p}, como los presentan sus registros legislativos oficiales.`,
      "comment-periods": (p: string) => `Periodos de comentarios públicos abiertos en ${p}: cuándo cierra cada uno y dónde comentar.`,
    },
    none: {
      meetings: (p: string) => `Citizai no tiene reuniones públicas próximas para ${p} en este momento.`,
      bills: (p: string) => `Citizai todavía no tiene proyectos de ley de ${p}.`,
      "comment-periods": (p: string) => `Citizai no tiene periodos de comentarios públicos abiertos para ${p} en este momento.`,
      news: (p: string) => `No hay noticias locales recientes de ${p}.`,
    },
    unreachable: (source: string) => `Citizai no pudo leer las próximas reuniones en ${source}. Consúltalas en el calendario oficial.`,
    seeAll: (n: number) => `VER LOS ${n}`,
    officialSource: "FUENTE OFICIAL", commentHere: "COMENTAR EN EL SITIO OFICIAL", openCitizai: "ABRIR CITIZAI",
    when: "Cuándo", where: "Dónde", body: "Organismo público", closes: "Cierre de comentarios", board: "Junta", regulation: "Reglamento", stage: "Etapa", kind: "Tipo",
    status: "Estado", sponsor: "Autor", introduced: "Presentado", lastAction: "Última acción", summary: "Resumen del registro oficial", checked: "Última revisión",
    fromSource: "De la fuente oficial. Los títulos y las descripciones aparecen como los publica la fuente, a menudo en inglés.",
    confirm: "Informativo. Confirma las fechas y los detalles con la fuente oficial.",
    newsNote: "Titulares de los medios que Citizai sigue. Cada uno enlaza al sitio del medio.",
    footer: "Citizai es gratis y de código abierto, de Pasquines y Opsin. Ninguna IA escribió esta página.",
    about: "Acerca de", privacy: "Privacidad", terms: "Términos", feeds: "Feeds abiertos", code: "Código", credits: "Créditos",
    other: "English", otherLang: "en", skip: "Ir al contenido", breadcrumb: "Ruta de navegación", home: "Citizai",
    notFound: "Página no encontrada", notFoundText: "Este elemento ya no aparece. Puede que ya haya pasado o que su fuente lo haya quitado.",
    locale: "es-US", ogLocale: "es_US",
  },
} as const;

// --- Data -------------------------------------------------------------------

const defaultEvents = (now: Date): PublicEvent[] => [...starterEvents(now), ...officialEvents(now)] as PublicEvent[];
const startOfToday = (now: Date) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

export const isMeeting = (event: PublicEvent) => event.type === "Government Meeting";
export const isCommentPeriod = (event: PublicEvent) => !!event.forum;

export function meetingsFor(code: Jurisdiction, events: PublicEvent[], now: Date) {
  return events.filter(e => e.jurisdiction === code && isMeeting(e) && e.date >= startOfToday(now)).sort((a, b) => a.date.getTime() - b.date.getTime());
}
export function commentPeriodsFor(code: Jurisdiction, events: PublicEvent[], now: Date) {
  return events.filter(e => e.jurisdiction === code && isCommentPeriod(e) && e.date >= startOfToday(now)).sort((a, b) => a.date.getTime() - b.date.getTime());
}

/** A bill's id without its place prefix, for its address: "us:119:hr:1234" → "119:hr:1234". */
export const billSlug = (bill: Pick<BillRecord, "id" | "jurisdiction">) => bill.id.startsWith(`${bill.jurisdiction}:`) ? bill.id.slice(bill.jurisdiction.length + 1) : bill.id;
const pathSegment = (value: string) => encodeURIComponent(value).replace(/%3A/gi, ":");

// --- What goes in search ------------------------------------------------------

const words = (text: string | null | undefined) => (text ?? "").trim().split(/\s+/).filter(Boolean).length;
/** Lists with fewer than this many items stay out of search. */
export const MIN_LIST_ITEMS = 3;
/** A bill page goes in search when its official summary says something (15 words or more). */
export const billIndexable = (bill: BillRecord) => words(bill.summary) >= 15;
/** A meeting page goes in search with a description of some length, or a place and who is meeting. */
export const meetingIndexable = (event: PublicEvent) => words(event.description) >= 15 || (!!event.location && (!!event.publicBody || words(event.description) >= 5));
export const commentPeriodIndexable = (event: PublicEvent) => !!event.forum && (!!event.forum.board || !!event.forum.chapter);

// --- HTML -----------------------------------------------------------------------

export const esc = (value: unknown) => String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const jsonLd = (data: unknown) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;
export const localPath = (lang: Lang, path: string) => lang === "es" ? `/es${path === "/" ? "" : path}` : path;
const absolute = (path: string) => SITE_URL + path;

function formatDay(date: Date | string, lang: Lang) {
  const value = typeof date === "string" ? new Date(`${date.slice(0, 10)}T00:00:00Z`) : date;
  if (Number.isNaN(value.getTime())) return String(date);
  return value.toLocaleDateString(T[lang].locale, { weekday: "short", month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}
function formatTime(iso: string, place: PublicPlace, lang: Lang) {
  return new Date(iso).toLocaleTimeString(T[lang].locale, { hour: "numeric", minute: "2-digit", timeZone: place.timeZone, timeZoneName: "short" });
}
function eventWhen(event: PublicEvent, place: PublicPlace, lang: Lang) {
  const day = formatDay(event.date, lang);
  if (event.startsAt) return `${day}, ${formatTime(event.startsAt, place, lang)}${event.endsAt ? ` – ${formatTime(event.endsAt, place, lang)}` : ""}`;
  return event.time ? `${day}, ${event.time}` : day;
}
const linkButton = (href: string, label: string, kind = "") => `<a class="button${kind ? ` ${kind}` : ""}" href="${esc(href)}" rel="noopener">${esc(label)}</a>`;
const facts = (rows: Array<[string, string | null | undefined]>) => {
  const shown = rows.filter(([, value]) => value);
  return shown.length ? `<dl>${shown.map(([term, value]) => `<dt>${esc(term)}</dt><dd>${esc(value)}</dd>`).join("")}</dl>` : "";
};

export type Page = { status: number; title: string; description: string; path: string; lang: Lang; noindex: boolean; body: string; crumbs: Array<[string, string]>; data?: unknown[] };

const STYLE = `
:root{--navy:#0A3161;--berry:#B31942;--text:#1f2937;--muted:#4b5563;--line:#e5e7eb;--bg:#fff;--radius:8px}
@media (prefers-color-scheme:dark){:root{--navy:#c7d6ee;--berry:#f0849e;--text:#f1f5f9;--muted:#cbd5e1;--line:#334155;--bg:#0b1220}}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}html[data-text-size="large"]{font-size:112.5%}html[data-text-size="larger"]{font-size:125%}
body{margin:0;font-family:Roboto,system-ui,-apple-system,"Segoe UI",sans-serif;color:var(--text);background:var(--bg);line-height:1.55}
a{color:var(--berry)}a:focus-visible,.button:focus-visible{outline:3px solid var(--navy);outline-offset:2px}
.skip{position:absolute;left:-999px}.skip:focus{left:1rem;top:1rem;background:var(--bg);padding:.5rem;z-index:2}
header,main,footer{max-width:46rem;margin:0 auto;padding:0 1.25rem}
header{display:flex;align-items:center;justify-content:space-between;gap:1rem;padding-top:1rem;padding-bottom:1rem;border-bottom:1px solid var(--line)}
.brand{display:flex;align-items:center;gap:.5rem;color:var(--text);text-decoration:none;font-weight:700;font-size:1.125rem}
.brand img{width:28px;height:28px}
nav.crumbs{font-size:.875rem;color:var(--muted);margin:1rem 0 0}nav.crumbs ol{list-style:none;padding:0;margin:0;display:flex;flex-wrap:wrap;gap:.25rem}
nav.crumbs li+li::before{content:"›";margin-right:.25rem}
h1{color:var(--navy);font-size:1.75rem;line-height:1.25;margin:.75rem 0}h2{color:var(--navy);font-size:1.25rem;margin:2rem 0 .5rem}h3{font-size:1rem;margin:1.25rem 0 0}
.lede{color:var(--muted)}.note{color:var(--muted);font-size:.875rem}
ul.items{list-style:none;padding:0;margin:0}ul.items li{padding:.75rem 0;border-bottom:1px solid var(--line)}
ul.items .meta{display:block;color:var(--muted);font-size:.875rem}
dl{display:grid;grid-template-columns:max-content 1fr;gap:.25rem 1rem;margin:1rem 0}dt{font-weight:500;color:var(--muted)}dd{margin:0}
.button{display:inline-block;margin:.5rem .5rem .5rem 0;padding:.625rem 1rem;border-radius:var(--radius);background:var(--berry);color:#fff;text-decoration:none;font-weight:500;text-transform:uppercase;letter-spacing:.06em;font-size:.875rem}
@media (prefers-color-scheme:dark){.button{background:#B31942}}
.button.secondary{background:transparent;color:var(--berry);border:1px solid var(--berry)}
footer{margin-top:3rem;padding-top:1rem;padding-bottom:2rem;border-top:1px solid var(--line);font-size:.875rem;color:var(--muted)}
footer ul{list-style:none;padding:0;display:flex;flex-wrap:wrap;gap:1rem}
`;

export function renderPage(page: Page): string {
  const t = T[page.lang];
  const other = page.lang === "en" ? "es" : "en";
  const self = absolute(localPath(page.lang, page.path));
  const alternates = (["en", "es"] as const).map(lang => `<link rel="alternate" hreflang="${lang}" href="${absolute(localPath(lang, page.path))}" />`).join("\n    ");
  const crumbs = page.crumbs.map(([name, path], i) => i === page.crumbs.length - 1
    ? `<li aria-current="page">${esc(name)}</li>` : `<li><a href="${esc(localPath(page.lang, path))}">${esc(name)}</a></li>`).join("");
  const breadcrumbData = {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: page.crumbs.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: absolute(localPath(page.lang, path)) })),
  };
  return `<!DOCTYPE html>
<html lang="${page.lang}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <script>try{var s=localStorage.getItem("citizai-text-size");if(s==="large"||s==="larger")document.documentElement.dataset.textSize=s}catch(e){}</script>
    <title>${esc(page.title)} | Citizai</title>
    <meta name="description" content="${esc(page.description)}" />
    ${page.noindex ? `<meta name="robots" content="noindex, follow" />` : `<link rel="canonical" href="${self}" />`}
    ${page.status === 200 ? `${alternates}\n    <link rel="alternate" hreflang="x-default" href="${absolute(page.path)}" />` : ""}
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Citizai" />
    <meta property="og:locale" content="${t.ogLocale}" />
    <meta property="og:title" content="${esc(page.title)}" />
    <meta property="og:description" content="${esc(page.description)}" />
    <meta property="og:url" content="${self}" />
    <meta property="og:image" content="${SITE_URL}/og/home.png" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="theme-color" content="#B31947" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <link rel="icon" href="/favicon.ico" sizes="32x32" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&display=swap" rel="stylesheet" />
    <style>${STYLE.replace(/\n/g, "")}</style>
    ${page.status === 200 ? [breadcrumbData, ...(page.data ?? [])].map(jsonLd).join("\n    ") : ""}
  </head>
  <body>
    <a class="skip" href="#main">${esc(t.skip)}</a>
    <header>
      <a class="brand" href="/"><img src="/favicon.svg" alt="" width="28" height="28" />Citizai</a>
      <a href="${esc(localPath(other, page.path))}" hreflang="${other}" lang="${other}">${esc(t.other)}</a>
    </header>
    <main id="main">
      <nav class="crumbs" aria-label="${esc(t.breadcrumb)}"><ol>${crumbs}</ol></nav>
      ${page.body}
      <p>${linkButton("/", t.openCitizai, "secondary")}</p>
    </main>
    <footer>
      <p>${esc(t.footer)}</p>
      <ul>
        <li><a href="/about">${esc(t.about)}</a></li>
        <li><a href="/privacy">${esc(t.privacy)}</a></li>
        <li><a href="/terms">${esc(t.terms)}</a></li>
        <li><a href="/feeds">${esc(t.feeds)}</a></li>
        <li><a href="${esc(localPath(page.lang, "/credits"))}">${esc(t.credits)}</a></li>
        <li><a href="https://github.com/Pasquines/citizai">${esc(t.code)}</a></li>
      </ul>
    </footer>
  </body>
</html>
`;
}

// --- Pages ------------------------------------------------------------------------

const placePath = (place: PublicPlace, section?: Section, id?: string) =>
  `/${place.slug}${section ? `/${section}` : ""}${id ? `/${pathSegment(id)}` : ""}`;

const meetingItem = (event: PublicEvent, place: PublicPlace, lang: Lang) =>
  `<li><a href="${esc(localPath(lang, placePath(place, "meetings", event.id)))}">${esc(event.title)}</a><span class="meta">${esc(eventWhen(event, place, lang))}${event.publicBody ? ` · ${esc(event.publicBody)}` : ""}</span></li>`;
const commentItem = (event: PublicEvent, place: PublicPlace, lang: Lang) =>
  `<li><a href="${esc(localPath(lang, placePath(place, "comment-periods", event.id)))}">${esc(event.forum?.subject ?? event.forum?.chapterTitle ?? event.title)}</a><span class="meta">${esc(T[lang].closes)}: ${esc(formatDay(event.date, lang))}${event.forum?.board ? ` · ${esc(event.forum.board)}` : ""}</span></li>`;
const billItem = (bill: BillRecord, place: PublicPlace, lang: Lang) => {
  const meta = [bill.status && bill.status !== "Unknown" ? bill.status : null, bill.introduced ? `${T[lang].introduced} ${formatDay(bill.introduced, lang)}` : null].filter(Boolean).join(" · ");
  return `<li><a href="${esc(localPath(lang, placePath(place, "bills", billSlug(bill))))}">${esc(bill.billNumber)}: ${esc(bill.title)}</a>${meta ? `<span class="meta">${esc(meta)}</span>` : ""}</li>`;
};
const newsItem = (item: NewsItem) =>
  `<li><a href="${esc(item.url)}" rel="noopener">${esc(item.title)}</a><span class="meta">${esc(item.source)}</span></li>`;

function eventData(event: PublicEvent, place: PublicPlace, lang: Lang) {
  return {
    "@context": "https://schema.org", "@type": "Event", name: event.title,
    startDate: event.startsAt ?? event.date.toISOString().slice(0, 10),
    ...(event.endsAt ? { endDate: event.endsAt } : {}),
    ...(event.description ? { description: event.description } : {}),
    ...(event.location ? { location: { "@type": "Place", name: event.location, address: event.location } } : {}),
    ...(event.publicBody ? { organizer: { "@type": "Organization", name: event.publicBody } } : {}),
    url: absolute(localPath(lang, placePath(place, "meetings", event.id))),
    ...(event.url ? { sameAs: event.url } : {}),
  };
}
function billData(bill: BillRecord, place: PublicPlace, lang: Lang) {
  return {
    "@context": "https://schema.org", "@type": "Legislation", name: bill.title, legislationIdentifier: bill.billNumber,
    legislationJurisdiction: { "@type": "AdministrativeArea", name: place.name.en },
    ...(bill.introduced ? { legislationDate: bill.introduced.slice(0, 10) } : {}),
    ...(bill.summary ? { abstract: bill.summary } : {}),
    url: absolute(localPath(lang, placePath(place, "bills", billSlug(bill)))), sameAs: bill.url,
  };
}
function regulationData(event: PublicEvent, place: PublicPlace, lang: Lang) {
  const forum = event.forum!;
  if (!forum.chapter) return null;
  return {
    "@context": "https://schema.org", "@type": "Legislation", name: forum.chapterTitle ?? forum.subject ?? forum.chapter,
    legislationIdentifier: forum.chapter, legislationType: "Regulation",
    legislationJurisdiction: { "@type": "AdministrativeArea", name: place.name.en },
    ...(forum.board ? { legislationPassedBy: { "@type": "GovernmentOrganization", name: forum.board } } : {}),
    url: absolute(localPath(lang, placePath(place, "comment-periods", event.id))), sameAs: forum.url,
  };
}

export async function buildPage(lang: Lang, segments: string[], deps: PublicPageDeps): Promise<Page | null> {
  const t = T[lang];
  const now = deps.now?.() ?? new Date();
  const events = () => (deps.events ?? defaultEvents)(now);
  const placesCrumb: [string, string] = [t.places, "/places"];
  const home: [string, string] = [t.home, "/"];
  const missing = (path: string, crumbs: Array<[string, string]>): Page =>
    ({ status: 404, lang, path, noindex: true, title: t.notFound, description: t.notFoundText, crumbs, body: `<h1>${esc(t.notFound)}</h1><p>${esc(t.notFoundText)}</p>` });

  if (segments.length === 1 && segments[0] === "places") {
    const list = PUBLIC_PLACES.map(p => `<li><a href="${esc(localPath(lang, placePath(p)))}">${esc(p.name[lang])}</a></li>`).join("");
    return { status: 200, lang, path: "/places", noindex: false, title: t.placesTitle, description: t.placesIntro, crumbs: [home, placesCrumb],
      body: `<h1>${esc(t.placesTitle)}</h1><p class="lede">${esc(t.placesIntro)}</p><ul class="items">${list}</ul>` };
  }

  const place = PUBLIC_PLACES.find(p => p.slug === segments[0]);
  if (!place || segments.length > 3) return null;
  const name = place.name[lang];
  const placeCrumb: [string, string] = [name, placePath(place)];
  // An empty list is only "none" when the official calendar was read; otherwise say so and link to it.
  const emptyNote = (key: Section) => {
    const unreachable = key === "meetings" ? deps.unreachableMeetings?.(place.code) : null;
    return unreachable
      ? `<p class="note">${esc(t.unreachable(unreachable.name))}</p><p>${linkButton(unreachable.url, t.officialSource)}</p>`
      : `<p class="note">${esc(t.none[key](name))}</p>`;
  };

  if (segments.length === 1) {
    const all = events();
    const [meetings, comments, bills, news] = [meetingsFor(place.code, all, now), commentPeriodsFor(place.code, all, now), await deps.bills(place.code), await deps.news(place.code)];
    const section = (key: Section, items: string[], total: number) => `<h2>${esc(t[key])}</h2>` +
      (items.length ? `<ul class="items">${items.join("")}</ul>${total > items.length ? linkButton(localPath(lang, placePath(place, key)), t.seeAll(total)) : ""}` : emptyNote(key));
    const body = [
      `<h1>${esc(t.placeTitle(name))}</h1><p class="lede">${esc(t.placeIntro(name))}</p>`,
      section("meetings", meetings.slice(0, 5).map(e => meetingItem(e, place, lang)), meetings.length),
      section("comment-periods", comments.slice(0, 5).map(e => commentItem(e, place, lang)), comments.length),
      section("bills", bills.slice(0, 5).map(b => billItem(b, place, lang)), bills.length),
      `<h2>${esc(t.news)}</h2>`,
      news.length ? `<ul class="items">${news.slice(0, 10).map(newsItem).join("")}</ul><p class="note">${esc(t.newsNote)}</p>` : `<p class="note">${esc(t.none.news(name))}</p>`,
      `<p class="note">${esc(t.confirm)}</p>`,
    ].join("\n");
    const count = meetings.length + comments.length + bills.length + Math.min(news.length, 10);
    return { status: 200, lang, path: placePath(place), noindex: count < MIN_LIST_ITEMS, title: t.placeTitle(name), description: t.placeIntro(name), crumbs: [home, placesCrumb, placeCrumb], body };
  }

  const key = segments[1] as Section;
  if (!SECTIONS.includes(key)) return null;
  const sectionCrumb: [string, string] = [t[key], placePath(place, key)];

  if (segments.length === 2) {
    const items = key === "bills" ? (await deps.bills(place.code)).map(b => billItem(b, place, lang))
      : key === "meetings" ? meetingsFor(place.code, events(), now).map(e => meetingItem(e, place, lang))
      : commentPeriodsFor(place.code, events(), now).map(e => commentItem(e, place, lang));
    const title = t.sectionTitle(t[key], name);
    const intro = t.sectionIntro[key](name);
    const body = `<h1>${esc(title)}</h1><p class="lede">${esc(intro)}</p>` +
      (items.length ? `<ul class="items">${items.join("")}</ul><p class="note">${esc(t.fromSource)} ${esc(t.confirm)}</p>` : emptyNote(key));
    return { status: 200, lang, path: placePath(place, key), noindex: items.length < MIN_LIST_ITEMS, title, description: intro, crumbs: [home, placesCrumb, placeCrumb, sectionCrumb], body };
  }

  const id = segments[2];
  const path = placePath(place, key, id);
  const crumbsFor = (title: string): Array<[string, string]> => [home, placesCrumb, placeCrumb, sectionCrumb, [title, path]];

  if (key === "bills") {
    const bill = await deps.bill(`${place.code}:${id}`);
    if (!bill || bill.jurisdiction !== place.code) return missing(path, [home, placesCrumb, placeCrumb, sectionCrumb]);
    const title = `${bill.billNumber}: ${bill.title}`;
    const body = [
      `<h1>${esc(title)}</h1>`,
      facts([
        [t.status, bill.status && bill.status !== "Unknown" ? bill.status : null], [t.sponsor, bill.sponsor],
        [t.introduced, bill.introduced ? formatDay(bill.introduced, lang) : null], [t.lastAction, bill.lastAction],
      ]),
      bill.summary ? `<h2>${esc(t.summary)}</h2><p>${esc(bill.summary)}</p>` : "",
      `<p>${linkButton(bill.url, t.officialSource)}</p>`,
      `<p class="note">${esc(t.fromSource)} ${esc(t.checked)}: ${esc(formatDay(bill.fetchedAt, lang))}.</p>`,
    ].join("\n");
    const description = bill.summary ? bill.summary.slice(0, 300) : `${bill.billNumber}, ${name}: ${bill.title}`.slice(0, 300);
    return { status: 200, lang, path, noindex: !billIndexable(bill), title, description, crumbs: crumbsFor(bill.billNumber), body, data: [billData(bill, place, lang)] };
  }

  const event = events().find(e => e.id === id && e.jurisdiction === place.code && (key === "meetings" ? isMeeting(e) : isCommentPeriod(e)));
  if (!event) return missing(path, [home, placesCrumb, placeCrumb, sectionCrumb]);

  if (key === "meetings") {
    const body = [
      `<h1>${esc(event.title)}</h1>`,
      facts([[t.when, eventWhen(event, place, lang)], [t.where, event.location], [t.body, event.publicBody]]),
      event.description ? `<p>${esc(event.description)}</p>` : "",
      event.url ? `<p>${linkButton(event.url, t.officialSource)}</p>` : "",
      `<p class="note">${esc(t.fromSource)} ${esc(t.confirm)}</p>`,
    ].join("\n");
    const description = `${eventWhen(event, place, lang)}. ${event.description ?? event.title}`.slice(0, 300);
    return { status: 200, lang, path, noindex: !meetingIndexable(event), title: event.title, description, crumbs: crumbsFor(event.title), body, data: [eventData(event, place, lang)] };
  }

  const forum = event.forum!;
  const title = forum.subject ?? forum.chapterTitle ?? event.title;
  const body = [
    `<h1>${esc(title)}</h1>`,
    facts([[t.closes, formatDay(event.date, lang)], [t.board, forum.board], [t.regulation, [forum.chapter, forum.chapterTitle].filter(Boolean).join(" ") || null], [t.kind, forum.kind], [t.stage, forum.stage]]),
    `<p>${linkButton(forum.url, t.commentHere)}</p>`,
    `<p class="note">${esc(t.fromSource)} ${esc(t.confirm)}</p>`,
  ].join("\n");
  const description = `${t.closes}: ${formatDay(event.date, lang)}. ${event.description ?? ""}`.trim().slice(0, 300);
  const data = regulationData(event, place, lang);
  return { status: 200, lang, path, noindex: !commentPeriodIndexable(event), title, description, crumbs: crumbsFor(title), body, data: data ? [data] : [] };
}

// --- Sitemap ------------------------------------------------------------------------

export type SitemapEntry = { path: string };

/** Every public place page that goes in search, in English (Spanish versions are listed as alternates). */
export async function publicSitemapPaths(deps: PublicPageDeps): Promise<string[]> {
  const now = deps.now?.() ?? new Date();
  const all = (deps.events ?? defaultEvents)(now);
  const paths: string[] = ["/places", "/credits"];
  for (const place of PUBLIC_PLACES) {
    const meetings = meetingsFor(place.code, all, now);
    const comments = commentPeriodsFor(place.code, all, now);
    const bills = await deps.bills(place.code).catch(() => [] as BillRecord[]);
    const news = await deps.news(place.code).catch(() => [] as NewsItem[]);
    if (meetings.length + comments.length + bills.length + Math.min(news.length, 10) >= MIN_LIST_ITEMS) paths.push(placePath(place));
    if (meetings.length >= MIN_LIST_ITEMS) paths.push(placePath(place, "meetings"));
    if (bills.length >= MIN_LIST_ITEMS) paths.push(placePath(place, "bills"));
    if (comments.length >= MIN_LIST_ITEMS) paths.push(placePath(place, "comment-periods"));
    paths.push(...meetings.filter(meetingIndexable).map(e => placePath(place, "meetings", e.id)));
    paths.push(...comments.filter(commentPeriodIndexable).map(e => placePath(place, "comment-periods", e.id)));
    paths.push(...bills.filter(billIndexable).map(b => placePath(place, "bills", billSlug(b))));
  }
  return paths;
}

const xml = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** The app's public pages plus the place pages, each with its English and Spanish address. */
export function sitemapDocument(placePaths: string[], lastmod = new Date().toISOString().slice(0, 10)): string {
  const app = publicPaths.map(path => `  <url><loc>${SITE_URL}${path === "/" ? "/" : path}</loc><lastmod>${lastmod}</lastmod></url>`);
  const places = placePaths.map(path => {
    const en = xml(absolute(path)), es = xml(absolute(localPath("es", path)));
    const links = `<xhtml:link rel="alternate" hreflang="en" href="${en}"/><xhtml:link rel="alternate" hreflang="es" href="${es}"/>`;
    return `  <url><loc>${en}</loc><lastmod>${lastmod}</lastmod>${links}</url>\n  <url><loc>${es}</loc><lastmod>${lastmod}</lastmod>${links}</url>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${[...app, ...places].join("\n")}\n</urlset>\n`;
}

// --- Routes and cache ---------------------------------------------------------------

const CACHE_MS = 10 * 60 * 1000;
const MAX_CACHED = 2000;
const cache = new Map<string, { at: number; status: number; html: string }>();
export function clearPublicPageCache() { cache.clear(); sitemapCache = null; }
let sitemapCache: { at: number; body: string } | null = null;

export function registerPublicPages(app: Express, deps: PublicPageDeps) {
  const handler = (lang: Lang) => async (req: Request, res: Response, next: NextFunction) => {
    const segments = req.path.split("/").filter(Boolean).slice(lang === "es" ? 1 : 0).map(s => { try { return decodeURIComponent(s); } catch { return s; } });
    if (!segments.length || !(segments[0] === "places" || PUBLIC_PLACES.some(p => p.slug === segments[0]))) return next();
    const key = `${lang}:${segments.join("/")}`;
    const now = Date.now();
    let hit = cache.get(key);
    if (!hit || now - hit.at > CACHE_MS) {
      try {
        const page = await buildPage(lang, segments, deps);
        if (!page) return next();
        hit = { at: now, status: page.status, html: renderPage(page) };
        if (cache.size >= MAX_CACHED) cache.delete(cache.keys().next().value!);
        cache.set(key, hit);
      } catch (error) {
        console.error("Public page error:", error);
        return res.status(503).type("text/plain").send("This page is unavailable right now. Please try again soon.");
      }
    }
    res.status(hit.status).type("text/html; charset=utf-8").set("Cache-Control", hit.status === 200 ? "public, max-age=600" : "no-store").send(hit.html);
  };
  app.get(/^\/es\/[^/]+(?:\/[^/]+){0,2}\/?$/, handler("es"));
  app.get(/^\/[^/]+(?:\/[^/]+){0,2}\/?$/, handler("en"));

  app.get("/sitemap.xml", async (_req, res) => {
    try {
      if (!sitemapCache || Date.now() - sitemapCache.at > 60 * 60 * 1000) {
        sitemapCache = { at: Date.now(), body: sitemapDocument(await publicSitemapPaths(deps)) };
      }
      res.type("application/xml").set("Cache-Control", "public, max-age=3600").send(sitemapCache.body);
    } catch (error) {
      console.error("Sitemap error:", error);
      res.type("application/xml").set("Cache-Control", "public, max-age=600").send(sitemapDocument([]));
    }
  });
}
