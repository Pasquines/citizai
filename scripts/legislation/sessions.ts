import { chamberSources, type ChamberId, type SessionRecord } from "../../shared/legislation";
import { document, nodes, text, attr } from "./html";
import { politeFetch } from "./http";

export function easternTimestamp(value: string): string | null {
  const match = value.match(/^(\d{4})-?(\d\d)-?(\d\d)T(\d\d):?(\d\d)(?::?(\d\d))?$/);
  if (!match) return null;
  const iso = `${match[1]}-${match[2]}-${match[3]}T${match[4]}:${match[5]}:${match[6] || "00"}`;
  const probe = new Date(`${iso}Z`);
  const offset = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", timeZoneName: "shortOffset" })
    .formatToParts(probe).find(p => p.type === "timeZoneName")?.value.match(/GMT([+-])(\d+)(?::(\d+))?/);
  if (!offset) return null;
  const result = new Date(`${iso}${offset[1]}${offset[2].padStart(2, "0")}:${(offset[3] || "0").padStart(2, "0")}`);
  return Number.isNaN(result.getTime()) ? null : result.toISOString();
}
export function unknownSession(id: ChamberId, now = new Date()): SessionRecord {
  return { id, status: "Unknown", sourceUrl: chamberSources[id].sourceUrl,
    fetchedAt: null, evidenceAt: null, validUntil: null, evidence: "", lastSitting: null };
}
// Never use HTTP retrieval time, XML build time, or a future schedule as sitting evidence.
export function parseHouse(xml: string, sourceUrl: string, now = new Date()): SessionRecord {
  const record = { ...unknownSession("us_house", now), sourceUrl, fetchedAt: now.toISOString() };
  const actions = [...xml.matchAll(/<floor_action\b[^>]*>([\s\S]*?)<\/floor_action>/g)].flatMap(match => {
    const stamp = match[1].match(/<action_time\b[^>]*for-search="([^"]+)"/)?.[1];
    const at = stamp ? easternTimestamp(stamp) : null;
    const description = text(document(match[1].match(/<action_description>([\s\S]*?)<\/action_description>/)?.[1] || ""));
    return at ? [{ at, description }] : [];
  }).sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const boundary = actions.find(a => /\b(adjourn(?:ed|s)?|recess(?:ed)?|convened|reconvened|resumed|called to order)\b/i.test(a.description));
  // Any official floor action today means the House sat today.
  if (actions[0] && Date.parse(actions[0].at) <= now.getTime()) record.lastSitting = actions[0].at;
  if (!boundary || !actions[0]) return record;
  const latest = actions[0].at;
  const age = now.getTime() - Date.parse(latest);
  if (age < 0 || age > 30 * 60000) return { ...record, evidenceAt: latest, evidence: actions[0].description };
  // A recess is neither confirmed sitting nor adjournment.
  const status = /\badjourn/i.test(boundary.description) ? "Adjourned"
    : /\brecess/i.test(boundary.description) ? "Unknown" : "In Session";
  return { ...record, status, evidenceAt: latest, evidence: boundary.description,
    validUntil: new Date(Date.parse(latest) + 30 * 60000).toISOString() };
}
export function parseSenate(html: string, now = new Date()): SessionRecord {
  const record = { ...unknownSession("us_senate", now), fetchedAt: now.toISOString() };
  const root = document(html);
  // Parse only a dated official proceedings summary, not webcast scheduling JS.
  for (const table of nodes(root, "table")) {
    const content = text(table);
    const match = content.match(/(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday),\s+([A-Za-z]+)\s+(\d{1,2}),\s+(\d{4})\s+The Senate convened[\s\S]*?adjourned at\s+(\d{1,2}):(\d{2})\s*([ap])\.?m/i);
    if (!match) continue;
    const months = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
    const month = months.indexOf(match[1].toLowerCase().slice(0, 3)) + 1;
    if (!month) continue;
    const hour = Number(match[4]) % 12 + (match[6].toLowerCase() === "p" ? 12 : 0);
    const evidenceAt = easternTimestamp(`${match[3]}-${String(month).padStart(2, "0")}-${match[2].padStart(2, "0")}T${String(hour).padStart(2, "0")}:${match[5]}`);
    if (!evidenceAt) continue;
    const age = now.getTime() - Date.parse(evidenceAt);
    return { ...record, lastSitting: age >= 0 ? evidenceAt : null, status: age >= 0 && age < 30 * 60000 ? "Adjourned" : "Unknown",
      evidenceAt, validUntil: new Date(Date.parse(evidenceAt) + 30 * 60000).toISOString(), evidence: match[0] };
  }
  // Last sitting only (never live status): a dated entry that says the Senate
  // convened, including short pro forma sessions. Future "convene at" schedules
  // don't match because they never say "convened".
  return { ...record, lastSitting: senateLastSitting(text(root), now) };
}
export function senateLastSitting(pageText: string, now = new Date()): string | null {
  const months = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  const pattern = /(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday),\s+([A-Za-z]+)\.?\s+(\d{1,2}),\s+(\d{4})[\s\S]{0,600}?The Senate convened at\s+(\d{1,2}):(\d{2})\s*([ap])\.?\s*m/gi;
  let latest: string | null = null;
  for (const match of pageText.matchAll(pattern)) {
    const month = months.indexOf(match[1].toLowerCase().slice(0, 3)) + 1;
    if (!month) continue;
    const hour = Number(match[4]) % 12 + (match[6].toLowerCase() === "p" ? 12 : 0);
    const at = easternTimestamp(`${match[3]}-${String(month).padStart(2, "0")}-${match[2].padStart(2, "0")}T${String(hour).padStart(2, "0")}:${match[5]}`);
    if (!at || Date.parse(at) > now.getTime()) continue;
    if (!latest || Date.parse(at) > Date.parse(latest)) latest = at;
  }
  return latest;
}
export async function importSessions() {
  const records: SessionRecord[] = [];
  for (const id of Object.keys(chamberSources) as ChamberId[]) {
    try {
      if (id === "us_house") {
        // Today's floor record first; on days without one, look back up to a week
        // for the most recent sitting (last sitting only, never live status).
        let record: SessionRecord | null = null;
        for (let back = 0; back <= 7 && !record?.lastSitting; back++) {
          const day = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" })
            .format(new Date(Date.now() - back * 86400000)).replaceAll("-", "");
          const url = `https://clerk.house.gov/floor/${day}.xml`;
          try {
            const parsed = parseHouse(await politeFetch(url), url);
            record = back === 0 ? parsed : { ...unknownSession("us_house"), fetchedAt: parsed.fetchedAt, sourceUrl: parsed.sourceUrl, lastSitting: parsed.lastSitting };
          } catch { /* No floor record that day. */ }
        }
        records.push(record ?? unknownSession("us_house"));
      } else if (id === "us_senate") records.push(parseSenate(await politeFetch(chamberSources[id].sourceUrl)));
      else records.push(unknownSession(id)); // No verified live PR chamber feed; never infer from SUTRA or a recess calendar.
    } catch (error) {
      console.warn(`${id}: official source unavailable — ${error instanceof Error ? error.message : "unknown error"}`);
      records.push(unknownSession(id));
    }
  }
  return records;
}
