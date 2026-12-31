import type { Express } from "express";
import { stateCommentPeriods } from "./feed-cards";
import { officialEvents } from "./official-events";
import { z } from "zod";
import type { Jurisdiction } from "@shared/legislation";
import { PLACES } from "@shared/places";

/** A search hit from an official public-records source, shown with its source link. */
export type PublicRecord = {
  id: string;
  title: string;
  kind: string;
  summary: string | null;
  date: string | null;
  // Agency for Federal Register documents; court for cases.
  issuer: string | null;
  // Federal Register comment deadline, when the document is open for public comment.
  commentsCloseOn: string | null;
  reference: string | null;
  url: string;
};

export type RecordSearch = { records: PublicRecord[]; availability: "available" | "unavailable"; message?: string; sourceUrl: string };

type FetchLike = typeof fetch;
const TIMEOUT = 12_000;

function clean(text: unknown, max = 600) {
  if (typeof text !== "string") return null;
  const plain = text.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
  return plain ? (plain.length > max ? `${plain.slice(0, max - 1)}…` : plain) : null;
}

const federalRegisterDoc = z.object({
  document_number: z.string(),
  title: z.string(),
  type: z.string().nullish(),
  abstract: z.string().nullish(),
  publication_date: z.string().nullish(),
  html_url: z.string().url(),
  comments_close_on: z.string().nullish(),
  agencies: z.array(z.object({ name: z.string().nullish(), raw_name: z.string().nullish() })).nullish(),
});

/** Federal Register documents: rules, proposed rules, notices and presidential documents. */
export async function searchFederalRegister(query: string, options: { openForComment?: boolean; fetchImpl?: FetchLike } = {}): Promise<RecordSearch> {
  const sourceUrl = "https://www.federalregister.gov/";
  const params = new URLSearchParams([
    ["conditions[term]", query],
    ["per_page", "8"],
    ["order", "relevance"],
    ...["document_number", "title", "type", "abstract", "publication_date", "html_url", "comments_close_on", "agencies"].map(f => ["fields[]", f]),
  ]);
  if (options.openForComment) params.append("conditions[comment_date][gte]", new Date().toISOString().slice(0, 10));
  try {
    const response = await (options.fetchImpl ?? fetch)(`https://www.federalregister.gov/api/v1/documents.json?${params}`, {
      signal: AbortSignal.timeout(TIMEOUT), headers: { Accept: "application/json", "User-Agent": "Citizai/1.0 (public records search)" },
    });
    if (!response.ok) throw new Error(String(response.status));
    const body = await response.json() as { results?: unknown[] };
    const records = (body.results ?? []).flatMap(item => {
      const doc = federalRegisterDoc.safeParse(item);
      if (!doc.success) return [];
      const d = doc.data;
      return [{
        id: `fr-${d.document_number}`,
        title: d.title,
        kind: d.type ?? "Document",
        summary: clean(d.abstract),
        date: d.publication_date ?? null,
        issuer: (d.agencies ?? []).map(a => a.name || a.raw_name).filter(Boolean).join(", ") || null,
        commentsCloseOn: d.comments_close_on ?? null,
        reference: `FR Doc. ${d.document_number}`,
        url: d.html_url,
      }];
    });
    return { records, availability: "available", sourceUrl };
  } catch {
    return { records: [], availability: "unavailable", message: "The Federal Register didn't respond. Try again shortly.", sourceUrl };
  }
}

const courtHit = z.object({
  cluster_id: z.union([z.number(), z.string()]).nullish(),
  caseName: z.string().nullish(),
  court: z.string().nullish(),
  dateFiled: z.string().nullish(),
  docketNumber: z.string().nullish(),
  absolute_url: z.string().nullish(),
  citation: z.array(z.string()).nullish(),
  opinions: z.array(z.object({ snippet: z.string().nullish() })).nullish(),
});

/** Court opinions from CourtListener (Free Law Project). Requires COURTLISTENER_API_TOKEN. */
export async function searchCourtCases(query: string, options: { court?: string; token?: string; fetchImpl?: FetchLike } = {}): Promise<RecordSearch> {
  const sourceUrl = "https://www.courtlistener.com/";
  const token = options.token ?? process.env.COURTLISTENER_API_TOKEN;
  if (!token) {
    return { records: [], availability: "unavailable", message: "Court case search isn't connected yet.", sourceUrl };
  }
  const params = new URLSearchParams({ q: query, type: "o", order_by: "score desc" });
  if (options.court) params.set("court", options.court);
  try {
    const response = await (options.fetchImpl ?? fetch)(`https://www.courtlistener.com/api/rest/v4/search/?${params}`, {
      signal: AbortSignal.timeout(TIMEOUT),
      headers: { Accept: "application/json", Authorization: `Token ${token}`, "User-Agent": "Citizai/1.0 (public records search)" },
    });
    if (!response.ok) throw new Error(String(response.status));
    const body = await response.json() as { results?: unknown[] };
    const records = (body.results ?? []).slice(0, 8).flatMap(item => {
      const hit = courtHit.safeParse(item);
      if (!hit.success || !hit.data.caseName || !hit.data.absolute_url) return [];
      const h = hit.data;
      return [{
        id: `cl-${h.cluster_id ?? h.absolute_url}`,
        title: h.caseName!,
        kind: "Court opinion",
        summary: clean(h.opinions?.find(o => o.snippet)?.snippet, 400),
        date: h.dateFiled ?? null,
        issuer: h.court ?? null,
        commentsCloseOn: null,
        reference: h.citation?.[0] ?? (h.docketNumber ? `No. ${h.docketNumber}` : null),
        url: new URL(h.absolute_url!, "https://www.courtlistener.com").toString(),
      }];
    });
    return { records, availability: "available", sourceUrl };
  } catch {
    return { records: [], availability: "unavailable", message: "CourtListener didn't respond. Try again shortly.", sourceUrl };
  }
}

// Federal courts covering each place (CourtListener court IDs): its district court and circuit.
/** CourtListener courts for each place, from the place configs; the national level is the Supreme Court. */
export const courtFilters: Record<string, string> = {
  all: "",
  ...Object.fromEntries(PLACES.flatMap(place => place.courts ? [[place.code === "us" ? "scotus" : place.code, place.courts.courtListener]] : [])),
};

/** A Federal Register document people can comment on now, with where to comment. */
export type CommentOpportunity = PublicRecord & { commentsCloseOn: string; commentUrl: string };

const commentDoc = federalRegisterDoc.extend({ comment_url: z.string().url().nullish() });

export const placeNames: Partial<Record<Jurisdiction, string>> =
  Object.fromEntries(PLACES.flatMap(place => place.federalRegister ? [[place.code, place.federalRegister]] : []));

async function fetchOpenDocs(params: URLSearchParams, fetchImpl: FetchLike) {
  const today = new Date().toISOString().slice(0, 10);
  params.append("conditions[comment_date][gte]", today);
  for (const f of ["document_number", "title", "type", "abstract", "publication_date", "html_url", "comments_close_on", "agencies", "comment_url"]) params.append("fields[]", f);
  const response = await fetchImpl(`https://www.federalregister.gov/api/v1/documents.json?${params}`, {
    signal: AbortSignal.timeout(TIMEOUT), headers: { Accept: "application/json", "User-Agent": "Citizai/1.0 (public comment feed)" },
  });
  if (!response.ok) throw new Error(String(response.status));
  const body = await response.json() as { results?: unknown[] };
  return (body.results ?? []).flatMap((item): CommentOpportunity[] => {
    const doc = commentDoc.safeParse(item);
    if (!doc.success || !doc.data.comments_close_on || doc.data.comments_close_on < today) return [];
    const d = doc.data;
    return [{
      id: `fr-${d.document_number}`,
      title: d.title,
      kind: d.type ?? "Document",
      summary: clean(d.abstract, 400),
      date: d.publication_date ?? null,
      issuer: (d.agencies ?? []).map(a => a.name || a.raw_name).filter(Boolean).join(", ") || null,
      commentsCloseOn: d.comments_close_on!,
      reference: `FR Doc. ${d.document_number}`,
      url: d.html_url,
      commentUrl: d.comment_url || d.html_url,
    }];
  });
}

/**
 * Federal Register documents open for public comment: ones that name the
 * reader's place, and significant proposed rules nationwide. No AI involved.
 */
export async function openForComment(place: Jurisdiction | null, fetchImpl: FetchLike = fetch) {
  const name = place ? placeNames[place] : undefined;
  const local = name
    ? fetchOpenDocs(new URLSearchParams([["conditions[term]", `"${name}"`], ["per_page", "40"], ["order", "newest"]]), fetchImpl)
        // Many notices list every state and territory; keep the ones about this place.
        .then(docs => docs.filter(d => `${d.title} ${d.summary ?? ""}`.includes(name)).slice(0, 6))
    : Promise.resolve([]);
  const national = fetchOpenDocs(new URLSearchParams([["conditions[type][]", "PRORULE"], ["conditions[significant]", "1"], ["per_page", "6"], ["order", "newest"]]), fetchImpl);
  const [l, n] = await Promise.allSettled([local, national]);
  const localDocs = l.status === "fulfilled" ? l.value : [];
  const ids = new Set(localDocs.map(d => d.id));
  return {
    local: localDocs,
    national: n.status === "fulfilled" ? n.value.filter(d => !ids.has(d.id)) : [],
    sourceUrl: "https://www.federalregister.gov/",
  };
}

const HOUR = 60 * 60 * 1000;
const commentCache = new Map<string, { at: number; value: Awaited<ReturnType<typeof openForComment>> }>();

// Favicons are fetched here, not by the reader's browser, so no third party sees who reads what.
type Favicon = { type: string; body: Buffer };
const faviconCache = new Map<string, { at: number; icon: Favicon | null }>();
const HOSTNAME = /^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

export async function fetchFavicon(domain: string, fetchImpl: FetchLike = fetch): Promise<Favicon | null> {
  const host = domain.toLowerCase().replace(/^www\./, "");
  if (!HOSTNAME.test(host)) return null;
  const cached = faviconCache.get(host);
  // Icons keep a week; a miss is retried after a day.
  if (cached && Date.now() - cached.at < (cached.icon ? 7 * 24 : 24) * HOUR) return cached.icon;
  let icon: Favicon | null = null;
  try {
    const response = await fetchImpl(`https://icons.duckduckgo.com/ip3/${host}.ico`, { signal: AbortSignal.timeout(6000) });
    const type = response.headers.get("content-type") ?? "";
    const body = Buffer.from(await response.arrayBuffer());
    if (response.ok && /^image\//.test(type) && body.length > 0 && body.length <= 100_000) icon = { type, body };
  } catch { /* Leave it blank. */ }
  if (faviconCache.size >= 500) faviconCache.delete(faviconCache.keys().next().value!);
  faviconCache.set(host, { at: Date.now(), icon });
  return icon;
}

export function registerPublicRecordRoutes(app: Express) {
  const input = z.object({ query: z.string().trim().min(2).max(200) });

  app.post("/api/records/federal-register", async (req, res) => {
    const body = input.extend({ openForComment: z.boolean().optional() }).safeParse(req.body);
    if (!body.success) return res.status(400).json({ error: "Enter a search term." });
    res.json(await searchFederalRegister(body.data.query, { openForComment: body.data.openForComment }));
  });

  app.post("/api/records/court-cases", async (req, res) => {
    const body = input.extend({ court: z.enum(Object.keys(courtFilters) as [keyof typeof courtFilters]).optional() }).safeParse(req.body);
    if (!body.success) return res.status(400).json({ error: "Enter a search term." });
    res.json(await searchCourtCases(body.data.query, { court: courtFilters[body.data.court ?? "all"] || undefined }));
  });

  // Refreshed at most hourly per place, so the feed costs the Federal Register little.
  app.get("/api/records/open-for-comment", async (req, res) => {
    const place = typeof req.query.place === "string" && req.query.place in placeNames ? req.query.place as Jurisdiction : null;
    const key = place ?? "us";
    // The place's own comment periods (Virginia's Town Hall) come first, from memory; the Federal Register's are cached.
    const withState = (value: Awaited<ReturnType<typeof openForComment>>) => ({ ...value, local: [...stateCommentPeriods(place, officialEvents(new Date())), ...value.local] });
    const cached = commentCache.get(key);
    if (cached && Date.now() - cached.at < HOUR) return res.json(withState(cached.value));
    const value = await openForComment(place);
    if (value.local.length || value.national.length) commentCache.set(key, { at: Date.now(), value });
    res.set("Cache-Control", "private, max-age=900").json(withState(value));
  });

  app.get("/api/favicon", async (req, res) => {
    const icon = typeof req.query.domain === "string" ? await fetchFavicon(req.query.domain) : null;
    if (!icon) return res.status(404).end();
    res.set({ "Content-Type": icon.type, "Cache-Control": "public, max-age=604800", "X-Content-Type-Options": "nosniff" }).send(icon.body);
  });
}
