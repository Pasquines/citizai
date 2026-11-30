import type { Express } from "express";
import { z } from "zod";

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
export const courtFilters = {
  all: "",
  scotus: "scotus",
  pr: "prd ca1",
  vi: "vid ca3",
  gu: "gud ca9",
  mp: "nmid ca9",
  dc: "dcd cadc",
  md: "mdd ca4",
  va: "vaed vawd ca4",
} as const;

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
}
