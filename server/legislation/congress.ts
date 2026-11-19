import { cleanArticleText } from "../../shared/feed-quality";
import { billRecordSchema, type BillRecord } from "../../shared/legislation";
import { importState, readBills, recordImport, saveBills } from "./repository";

const ROOT = "https://api.congress.gov/v3";
const regionNames: Record<string, string[]> = {
  DC: ["District of Columbia"], PR: ["Puerto Rico"], GU: ["Guam"],
  VI: ["Virgin Islands", "U.S. Virgin Islands"], MP: ["Northern Mariana Islands"], AS: ["American Samoa"],
};
const flights = new Map<string, Promise<void>>();
export async function congressJson(path: string) {
  if (!process.env.CONGRESS_API_KEY) throw new Error("Congress.gov API key is not configured.");
  if (!/^\/[a-z0-9/?=&+-]+$/i.test(path)) throw new Error("Invalid Congress API path");
  const response = await fetch(`${ROOT}${path}${path.includes("?") ? "&" : "?"}format=json`, {
    headers: { "X-Api-Key": process.env.CONGRESS_API_KEY, "User-Agent": "Citizai/1.0 (+https://github.com/Pasquines/citizai)" },
    signal: AbortSignal.timeout(15000), redirect: "error",
  });
  if (!response.ok) throw new Error(`Congress.gov returned HTTP ${response.status}`);
  const value = await response.json();
  if (value.error || value.errors) throw new Error("Congress.gov returned an API error");
  return value;
}
const types: Record<string, string> = {
  hr: "house-bill", s: "senate-bill", hjres: "house-joint-resolution", sjres: "senate-joint-resolution",
  hconres: "house-concurrent-resolution", sconres: "senate-concurrent-resolution",
  hres: "house-resolution", sres: "senate-resolution",
};
export function congressBill(raw: any, sponsor?: { name: string; region: string }): BillRecord {
  const type = String(raw.type ?? "").toLowerCase();
  if (!types[type] || !/^\d+$/.test(String(raw.number)) || !/^\d+$/.test(String(raw.congress))) {
    throw new Error("Congress.gov returned an invalid bill identifier");
  }
  const congress = Number(raw.congress);
  const suffix = congress % 100 >= 11 && congress % 100 <= 13 ? "th"
    : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[congress % 10] || "th";
  const sourceUrl = `https://www.congress.gov/bill/${congress}${suffix}-congress/${types[type]}/${raw.number}`;
  const names = Array.isArray(raw.sponsors) ? raw.sponsors.map((s: any) => s.fullName).filter(Boolean) : [];
  return billRecordSchema.parse({
    id: `us:${raw.congress}:${type}:${raw.number}`, jurisdiction: "us",
    billNumber: `${type.toUpperCase()} ${raw.number}`, title: raw.title,
    status: raw.latestAction?.text || "Unknown", lastAction: raw.latestAction?.text || null,
    sponsor: names.join("; ") || sponsor?.name || null,
    sponsorRegion: raw.sponsors?.[0]?.state || sponsor?.region || null,
    summary: "", introduced: raw.introducedDate || null, sourceUrl, url: sourceUrl,
    fetchedAt: new Date().toISOString(), sourceUpdatedAt: raw.updateDateIncludingText || raw.updateDate || null,
  });
}
export function parseCitation(query: string) {
  const match = query.trim().match(/^(H\.?\s*R\.?|S\.?|H\.?\s*J\.?\s*RES\.?|S\.?\s*J\.?\s*RES\.?|H\.?\s*CON\.?\s*RES\.?|S\.?\s*CON\.?\s*RES\.?|H\.?\s*RES\.?|S\.?\s*RES\.?)\s*(\d+)$/i);
  return match ? { type: match[1].replace(/[.\s]/g, "").toLowerCase(), number: match[2] } : null;
}
let cachedCongress: { number: number; fetchedAt: number } | undefined;
async function currentCongress(): Promise<number> {
  if (cachedCongress && Date.now() - cachedCongress.fetchedAt < 6 * 3600000) return cachedCongress.number;
  const data = await congressJson("/congress/current");
  const number = Number(data.congress?.number);
  if (!Number.isInteger(number) || number < 1) throw new Error("Current Congress is not available from the official API.");
  cachedCongress = { number, fetchedAt: Date.now() };
  return number;
}
async function hydrate(reference: BillRecord) {
  const [, congress, type, number] = reference.id.split(":");
  const data = await congressJson(`/bill/${congress}/${type}/${number}`);
  const bill = congressBill(data.bill);
  const summaries = await congressJson(`/bill/${congress}/${type}/${number}/summaries?limit=20`);
  const latest = (summaries.summaries ?? []).filter((s: any) => typeof s.text === "string")
    .sort((a: any, b: any) => String(b.updateDate ?? b.actionDate).localeCompare(String(a.updateDate ?? a.actionDate)))[0];
  bill.summary = latest ? cleanArticleText(latest.text) : "";
  await saveBills([bill]);
}
async function importFederal(sponsorRegion: string) {
  const id = `congress:${sponsorRegion || "recent"}`;
  const state = await importState(id);
  if (state?.last_success_at && Date.now() - new Date(state.last_success_at as string).getTime() < 6 * 3600000 && !state.error) return;
  try {
    const congress = await currentCongress();
    let records: BillRecord[] = [];
    let coverage: string;
    if (!sponsorRegion) {
      const data = await congressJson(`/bill/${congress}?limit=250&sort=updateDate+desc`);
      if (!Array.isArray(data.bills)) throw new Error("Congress.gov bill list was incomplete");
      records = data.bills.map((bill: any) => congressBill(bill));
      coverage = "Partial index: latest 250 updated federal bills plus previously imported records. Keyword search covers this database, not all Congress.gov history. Exact bill numbers are retrieved on demand.";
    } else {
      const members: any[] = [];
      for (let offset = 0; offset < 750; offset += 250) {
        const data = await congressJson(`/member/congress/${congress}?currentMember=true&limit=250&offset=${offset}`);
        if (!Array.isArray(data.members)) throw new Error("Congress.gov membership data was incomplete");
        members.push(...data.members);
        if (!data.pagination?.next) break;
      }
      const member = members.find(m => regionNames[sponsorRegion]?.includes(m.state));
      if (!member?.bioguideId || !member.name) throw new Error("A current delegate could not be confirmed from Congress.gov.");
      const data = await congressJson(`/member/${member.bioguideId}/sponsored-legislation?limit=250`);
      if (!Array.isArray(data.sponsoredLegislation)) throw new Error("Sponsored legislation is unavailable.");
      // The sponsored endpoint also returns amendments, sometimes with a null
      // type and no bill number. They must not become invented bill records.
      records = data.sponsoredLegislation.filter((b: any) => Number(b.congress) === congress &&
        !b.amendmentNumber && !String(b.url || "").includes("/amendment/"))
        .map((b: any) => congressBill(b, { name: member.name, region: sponsorRegion }));
      coverage = "Current-Congress bills sponsored by the delegate or Resident Commissioner; up to the latest 250 sponsored records, not cosponsored legislation.";
    }
    await saveBills(records);
    await recordImport(id, null, coverage);
  } catch (error) {
    await recordImport(id, error instanceof Error ? error.message : "Official import failed");
    throw error;
  }
}
export async function refreshFederal(query = "", sponsorRegion = "") {
  if (sponsorRegion && !regionNames[sponsorRegion]) throw new Error("Unsupported delegate region");
  const key = sponsorRegion || "recent";
  if (!flights.has(key)) flights.set(key, importFederal(sponsorRegion).finally(() => flights.delete(key)));
  await flights.get(key);
  const citation = parseCitation(query);
  if (citation) {
    const congress = await currentCongress();
    const existing = (await readBills("us", `${citation.type.toUpperCase()} ${citation.number}`, sponsorRegion))
      .find(b => b.id === `us:${congress}:${citation.type}:${citation.number}`);
    if (existing?.sponsor && existing.introduced && Date.now() - Date.parse(existing.fetchedAt) < 6 * 3600000) return;
    const raw = await congressJson(`/bill/${congress}/${citation.type}/${citation.number}`);
    await hydrate(congressBill(raw.bill));
  } else if (query) {
    const matches = await readBills("us", query, sponsorRegion);
    // Only hydrate requested results; never generate AI or precompute unread summaries.
    for (const bill of matches.slice(0, 6)) {
      if (!bill.introduced || !bill.sponsor) await hydrate(bill);
    }
  }
}
