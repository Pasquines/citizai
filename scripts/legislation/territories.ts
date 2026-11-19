import { billRecordSchema, type BillRecord } from "../../shared/legislation";
import { document, nodes, children, text, attr, parent } from "./html";
import { politeFetch } from "./http";

function officialHref(value: string, base: string) {
  const url = new URL(value, base);
  // Official legacy sites still publish http links to their own documents.
  if (url.protocol === "http:") url.protocol = "https:";
  return url.href;
}
export function parseSutra(html: string, base: string, fetchedAt = new Date().toISOString()): BillRecord[] {
  const records: BillRecord[] = [];
  for (const link of nodes(document(html), "a")) {
    if (!/^\/medidas\/\d+$/.test(attr(link, "href"))) continue;
    const content = text(link);
    const number = content.match(/Medida:\s*((?:PC|PS)\d+)/)?.[1];
    if (!number) continue; // Never treat nominations or progress-stage labels as bills/status.
    const title = content.match(/Título:\s*([\s\S]*?)(?:\s+Radicado\s+Aprobado por la Cámara|$)/)?.[1]?.trim();
    if (!title) continue;
    const sourceUrl = officialHref(attr(link, "href"), base);
    const sponsor = content.match(/Autor\(es\):\s*(.*?)(?:Co-Autor\(es\):|Título:)/)?.[1]?.trim() || null;
    const date = content.match(/Radicada\s+(\d{2})\/(\d{2})\/(\d{4})/);
    records.push(billRecordSchema.parse({
      id: `pr:${sourceUrl.split("/").pop()}`, jurisdiction: "pr", billNumber: number, title, sponsor,
      status: "Unknown", summary: "", introduced: date ? `${date[3]}-${date[1]}-${date[2]}` : null,
      sourceUrl, url: sourceUrl, fetchedAt, sourceUpdatedAt: null, lastAction: null,
    }));
  }
  return records;
}
export async function scrapePR() {
  const records: BillRecord[] = [];
  for (const chamber of ["PC", "PS"]) {
    const url = `https://sutra.oslpr.org/medidas?num_medida=${chamber}`;
    const first = await politeFetch(url);
    records.push(...parseSutra(first, url));
    const pages = nodes(document(first), "a").map(n => attr(n, "href"))
      .map(href => Number(href.match(/(?:\?|&)page=(\d+)/)?.[1] || 0));
    const last = Math.max(1, ...pages);
    // Bounded first/last listing pages. Never fetch disallowed SutraFiles documents.
    if (last > 1) {
      const latest = `${url}&page=${last}`;
      records.push(...parseSutra(await politeFetch(latest), latest));
    }
  }
  if (!records.length) throw new Error("No verified SUTRA bill metadata could be parsed.");
  return records;
}
export function parseGuam(html: string, sourceUrl: string, fetchedAt = new Date().toISOString()): BillRecord[] {
  const root = document(html);
  const records: BillRecord[] = [];
  const seen = new Set<string>();
  for (const link of nodes(root, "a")) {
    const number = text(link).match(/^Bill No\.\s*(.+)$/i)?.[1];
    if (!number || seen.has(number)) continue;
    const paragraph = parent(link, "p") ?? link.parentNode;
    const titleLink = nodes(paragraph, "a").find(n => n !== link && text(n).length > 30);
    if (!titleLink) continue;
    const siblings = children(paragraph.parentNode);
    const following = siblings.slice(siblings.indexOf(paragraph) + 1).filter(n => n.tagName).slice(0, 2).map(text).join(" ");
    const sponsor = following.match(/Sponsor:\s*(.*?)(?:\(?Introduced:|Tracking:|$)/i)?.[1]?.trim() || null;
    const introduced = following.match(/Introduced:\s*(\d{1,2})\/(\d{1,2})\/(\d{2,4})/i);
    const year = introduced ? (introduced[3].length === 2 ? `20${introduced[3]}` : introduced[3]) : null;
    const url = officialHref(attr(titleLink, "href"), sourceUrl);
    records.push(billRecordSchema.parse({
      id: `gu:${number}`, jurisdiction: "gu", billNumber: number, title: text(titleLink), sponsor,
      status: "Unknown", summary: "", lastAction: null,
      introduced: introduced ? `${year}-${introduced[1].padStart(2, "0")}-${introduced[2].padStart(2, "0")}` : null,
      sourceUrl, url, fetchedAt, sourceUpdatedAt: null,
    }));
    seen.add(number);
  }
  return records;
}
export async function scrapeGuam() {
  const firstUrl = "https://guamlegislature.gov/bills/";
  const html = await politeFetch(firstUrl);
  const records = parseGuam(html, firstUrl);
  const pages = new Set(nodes(document(html), "a").map(n => officialHref(attr(n, "href") || firstUrl, firstUrl))
    .filter(url => /^https:\/\/guamlegislature\.gov\/bills-page[2-9]\/?$/.test(url)));
  for (const page of [...pages].slice(0, 5)) records.push(...parseGuam(await politeFetch(page), page));
  if (!records.length) throw new Error("No verified Guam bills could be parsed.");
  return records;
}
export function parseCNMI(html: string, base: string, chamber: "House" | "Senate", fetchedAt = new Date().toISOString()): BillRecord[] {
  const records: BillRecord[] = [];
  for (const link of nodes(document(html), "a")) {
    const href = attr(link, "href");
    const id = href.match(/leg_sts\.asp\?legID=(\d+)/i)?.[1];
    const row = parent(link, "tr");
    if (!id || !row) continue;
    const cells = children(row).filter(n => n.tagName === "td");
    const number = cells[0] && text(cells[0]);
    if (!number || !/^\d+-\d+$/.test(number) || !cells[2]) continue;
    const sourceUrl = officialHref(href, base);
    records.push(billRecordSchema.parse({
      id: `mp:${id}`, jurisdiction: "mp", billNumber: `${chamber} Bill ${number}`,
      title: text(cells[2]), sponsor: text(cells[1]) || null, status: "Unknown",
      summary: "", lastAction: null, sourceUpdatedAt: null, introduced: null,
      url: sourceUrl, sourceUrl, fetchedAt,
    }));
  }
  return records;
}
export function cnmiDetails(bill: BillRecord, html: string): BillRecord {
  const fields = new Map<string, string>();
  for (const row of nodes(document(html), "tr")) {
    const cells = children(row).filter(n => n.tagName === "td");
    if (cells.length === 2) fields.set(text(cells[0]).replace(/:$/, ""), text(cells[1]));
  }
  return billRecordSchema.parse({
    ...bill,
    status: fields.get("Last Action/Location") || "Unknown",
    lastAction: fields.get("Last Action/Location") || null,
    introduced: fields.get("Date Introduced") || null,
    sourceUpdatedAt: fields.get("Last Updated") || null,
  });
}
export async function scrapeCNMI() {
  const records: BillRecord[] = [];
  for (const [page, chamber] of [["house.asp", "House"], ["senate.asp", "Senate"]] as const) {
    const base = `https://cnmileg.net/${page}`;
    const root = document(await politeFetch(base));
    const form = nodes(root, "form").find(n => attr(n, "action") === "leglist.asp");
    if (!form) throw new Error("CNMI current legislature form is unavailable");
    const legislature = nodes(form, "input").find(n => attr(n, "name") === "legsID");
    const section = nodes(form, "input").find(n => attr(n, "name") === "secID");
    const type = nodes(form, "option").find(n => text(n) === `${chamber} Bills`);
    const legsID = legislature && attr(legislature, "value");
    const secID = section && attr(section, "value");
    const legtypeID = type && attr(type, "value");
    if (![legsID, secID, legtypeID].every(v => v && /^\d+$/.test(v))) throw new Error("CNMI current bill filters could not be confirmed");
    const url = `https://cnmileg.net/leglist.asp?leg_legsID=${legsID}&legsID=${legsID}&legtypeID=${legtypeID}&secID=${secID}`;
    const bills = parseCNMI(await politeFetch(url), url, chamber);
    for (const bill of bills.slice(0, 100)) {
      records.push(cnmiDetails(bill, await politeFetch(bill.sourceUrl)));
    }
  }
  if (!records.length) throw new Error("No verified CNMI bills could be parsed.");
  return records;
}
export async function probeUSVI(): Promise<BillRecord[]> {
  await politeFetch("https://legvi.org/");
  throw new Error("USVI: no validated bill parser yet; official website has been returning a database error.");
}
export async function probeFono(): Promise<BillRecord[]> {
  await politeFetch("https://www.asfono.gov/underconstruction");
  throw new Error("American Samoa: House site is under construction; no verified structured bill index is implemented.");
}
