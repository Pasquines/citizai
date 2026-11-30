// Open States (https://openstates.org) importer for state legislatures.
// Open States collects bills from each legislature's official website; every
// record we keep links back to that official page, never to a third party.
import { officialUrl, type BillRecord, type Jurisdiction } from "../../shared/legislation";

const API = "https://v3.openstates.org/bills";
const PAGES = 5;          // 5 x 20 = the 100 most recently updated bills per state
const PER_PAGE = 20;
const PAUSE_MS = 7000;    // stay well inside the free API tier's per-minute limit

type OpenStatesBill = {
  id: string; identifier: string; title: string; session: string;
  updated_at?: string | null; first_action_date?: string | null;
  latest_action_date?: string | null; latest_action_description?: string | null;
  sponsorships?: Array<{ name: string; primary?: boolean }>;
  abstracts?: Array<{ abstract: string }>;
  sources?: Array<{ url: string }>;
};

const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/** Converts an Open States bill to a Citizai record, or null if it has no official source page. */
export function toBillRecord(jurisdiction: Jurisdiction, bill: OpenStatesBill, fetchedAt: string): BillRecord | null {
  const sourceUrl = bill.sources?.map(source => source.url.replace(/^http:\/\//, "https://")).find(officialUrl)
  if (!sourceUrl || !bill.identifier || !bill.title) return null
  const sponsor = bill.sponsorships?.find(item => item.primary)?.name ?? bill.sponsorships?.[0]?.name ?? null
  const action = bill.latest_action_description?.trim() || null
  return {
    id: `${jurisdiction}:${bill.session}:${bill.identifier.replace(/\s+/g, "")}`,
    jurisdiction, billNumber: bill.identifier, title: bill.title.trim(),
    status: action ?? "Unknown", sponsor, sponsorRegion: null,
    summary: bill.abstracts?.[0]?.abstract?.trim() ?? "",
    introduced: bill.first_action_date?.slice(0, 10) ?? null,
    lastAction: action && bill.latest_action_date ? `${bill.latest_action_date.slice(0, 10)}: ${action}` : action,
    url: sourceUrl, sourceUrl, fetchedAt,
    sourceUpdatedAt: bill.updated_at ?? null,
  }
}

export function openStatesImporter(jurisdiction: Jurisdiction, fetchImpl: typeof fetch = fetch, wait = pause) {
  return async (): Promise<BillRecord[]> => {
    const key = process.env.OPENSTATES_API_KEY
    if (!key) throw new Error("OPENSTATES_API_KEY is not set.")
    const fetchedAt = new Date().toISOString()
    const records: BillRecord[] = []
    for (let page = 1; page <= PAGES; page++) {
      if (page > 1) await wait(PAUSE_MS)
      const url = new URL(API)
      url.searchParams.set("jurisdiction", jurisdiction)
      url.searchParams.set("sort", "updated_desc")
      url.searchParams.set("per_page", String(PER_PAGE))
      url.searchParams.set("page", String(page))
      for (const include of ["sponsorships", "abstracts", "sources"]) url.searchParams.append("include", include)
      const response = await fetchImpl(url, { headers: { "X-API-KEY": key, Accept: "application/json" }, signal: AbortSignal.timeout(20000) })
      if (!response.ok) throw new Error(`Open States returned HTTP ${response.status}`)
      const body = await response.json() as { results?: OpenStatesBill[]; pagination?: { max_page?: number } }
      for (const bill of body.results ?? []) {
        const record = toBillRecord(jurisdiction, bill, fetchedAt)
        if (record) records.push(record)
      }
      if (!body.pagination?.max_page || page >= body.pagination.max_page) break
    }
    return records
  }
}
