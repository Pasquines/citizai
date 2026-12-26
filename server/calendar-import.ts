import { createHash } from "node:crypto";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import Parser from "rss-parser";
import { looksLikeJsonFeed, parseCivicFeed } from "./civic-feed";

/** A calendar entry ready to store as a civic event. `date` is the event's local calendar day at UTC midnight. */
export type ImportedEvent = {
  uid: string;
  title: string;
  description: string | null;
  date: Date;
  time: string | null;
  location: string | null;
  url: string | null;
};

export type ParsedCalendar = { title: string | null; kind: "ics" | "rss" | "json"; events: ImportedEvent[] };

const MAX_EVENTS = 500;
const DAY = 24 * 60 * 60 * 1000;

// ---------- ICS ----------

type Prop = { name: string; params: Record<string, string>; value: string };

function unfold(text: string): string[] {
  return text.replace(/\r\n?/g, "\n").replace(/\n[ \t]/g, "").split("\n").filter(Boolean);
}

function parseLine(line: string): Prop | null {
  // NAME;PARAM=VALUE;PARAM="VALUE":content — the first colon outside quotes ends the parameters.
  let inQuotes = false;
  let split = -1;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') inQuotes = !inQuotes;
    else if (c === ":" && !inQuotes) { split = i; break; }
  }
  if (split < 0) return null;
  const [name, ...rawParams] = line.slice(0, split).split(";");
  const params: Record<string, string> = {};
  for (const p of rawParams) {
    const eq = p.indexOf("=");
    if (eq > 0) params[p.slice(0, eq).toUpperCase()] = p.slice(eq + 1).replace(/^"|"$/g, "");
  }
  return { name: name.toUpperCase(), params, value: line.slice(split + 1) };
}

function unescapeText(value: string) {
  return value.replace(/\\n/gi, "\n").replace(/\\([,;\\])/g, "$1").trim();
}

type Stamp = { y: number; m: number; d: number; hh?: number; mm?: number; utc: boolean; tzid?: string };

function parseStamp(prop: Prop): Stamp | null {
  const match = prop.value.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/);
  if (!match) return null;
  const [, y, m, d, hh, mm, , z] = match;
  const allDay = prop.params.VALUE === "DATE" || hh === undefined;
  return {
    y: +y, m: +m, d: +d,
    ...(allDay ? {} : { hh: +hh!, mm: +mm! }),
    utc: !!z,
    tzid: prop.params.TZID,
  };
}

/** Wall-clock parts of an instant in a time zone. */
function zonedParts(instant: Date, timeZone: string) {
  try {
    const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", {
      timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(instant).map(p => [p.type, p.value]));
    return { y: +parts.year, m: +parts.month, d: +parts.day, hh: +parts.hour, mm: +parts.minute };
  } catch {
    return { y: instant.getUTCFullYear(), m: instant.getUTCMonth() + 1, d: instant.getUTCDate(), hh: instant.getUTCHours(), mm: instant.getUTCMinutes() };
  }
}

function formatTime(hh: number, mm: number) {
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${h12}:${String(mm).padStart(2, "0")} ${hh < 12 ? "AM" : "PM"}`;
}

/** Local day + display time for a stamp. UTC stamps are shown in the calendar's zone. */
function localize(stamp: Stamp, displayZone: string): { date: Date; time: string | null } {
  if (stamp.hh === undefined) return { date: new Date(Date.UTC(stamp.y, stamp.m - 1, stamp.d)), time: null };
  if (stamp.utc) {
    const p = zonedParts(new Date(Date.UTC(stamp.y, stamp.m - 1, stamp.d, stamp.hh, stamp.mm!)), displayZone);
    return { date: new Date(Date.UTC(p.y, p.m - 1, p.d)), time: formatTime(p.hh, p.mm) };
  }
  // Floating or TZID times are already wall-clock times for the event.
  return { date: new Date(Date.UTC(stamp.y, stamp.m - 1, stamp.d)), time: formatTime(stamp.hh, stamp.mm!) };
}

const WEEKDAYS = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];

/**
 * Occurrence days for simple recurrence rules (FREQ, INTERVAL, COUNT, UNTIL, weekly BYDAY).
 * Rules this can't expand faithfully keep only their first date rather than guessing.
 */
export function expandDays(start: Date, rrule: string | undefined, windowStart: Date, windowEnd: Date): Date[] {
  if (!rrule) return [start];
  const rule = Object.fromEntries(rrule.split(";").map(part => part.split("=") as [string, string]));
  const freq = rule.FREQ;
  const interval = Math.max(1, Number(rule.INTERVAL) || 1);
  const count = rule.COUNT ? Number(rule.COUNT) : Infinity;
  const untilMatch = rule.UNTIL?.match(/^(\d{4})(\d{2})(\d{2})/);
  const until = untilMatch ? new Date(Date.UTC(+untilMatch[1], +untilMatch[2] - 1, +untilMatch[3])) : null;
  const end = until && until < windowEnd ? until : windowEnd;
  const unsupported = ["BYMONTHDAY", "BYSETPOS", "BYYEARDAY", "BYWEEKNO", "BYMONTH", "BYHOUR"].some(k => k in rule) ||
    (rule.BYDAY && (freq !== "WEEKLY" || /\d/.test(rule.BYDAY)));
  if (!["DAILY", "WEEKLY", "MONTHLY", "YEARLY"].includes(freq) || unsupported) return [start];

  const days: Date[] = [];
  let emitted = 0;
  const push = (d: Date) => {
    emitted++;
    if (d >= windowStart && d <= end) days.push(d);
  };
  if (freq === "WEEKLY" && rule.BYDAY) {
    const byDays = rule.BYDAY.split(",").map(code => WEEKDAYS.indexOf(code)).filter(n => n >= 0).sort();
    const weekStart = new Date(start.getTime() - start.getUTCDay() * DAY);
    for (let w = 0; emitted < count && days.length < MAX_EVENTS; w += interval) {
      const base = weekStart.getTime() + w * 7 * DAY;
      if (base > end.getTime()) break;
      for (const wd of byDays) {
        const d = new Date(base + wd * DAY);
        if (d < start || emitted >= count) continue;
        if (d > end) break;
        push(d);
      }
    }
    return days;
  }
  for (let i = 0; emitted < count && days.length < MAX_EVENTS; i++) {
    const d = new Date(start);
    if (freq === "DAILY") d.setUTCDate(d.getUTCDate() + i * interval);
    if (freq === "WEEKLY") d.setUTCDate(d.getUTCDate() + i * interval * 7);
    if (freq === "MONTHLY") d.setUTCMonth(d.getUTCMonth() + i * interval);
    if (freq === "YEARLY") d.setUTCFullYear(d.getUTCFullYear() + i * interval);
    // Skip dates that rolled over (e.g., the 31st in a shorter month).
    if (freq === "MONTHLY" && d.getUTCDate() !== start.getUTCDate()) { emitted++; continue; }
    if (d > end) break;
    push(d);
  }
  return days;
}

export function parseIcs(text: string, options: { now?: Date; defaultZone?: string } = {}): ParsedCalendar {
  if (!/BEGIN:VCALENDAR/i.test(text)) throw new Error("Not an iCalendar file");
  const now = options.now ?? new Date();
  const windowStart = new Date(now.getTime() - 180 * DAY);
  const windowEnd = new Date(now.getTime() + 2 * 365 * DAY);
  const lines = unfold(text);
  let calendarTitle: string | null = null;
  let zone = options.defaultZone ?? "UTC";
  const events: ImportedEvent[] = [];
  const overrides: ImportedEvent[] = [];
  const overridden = new Set<string>();
  let current: Prop[] | null = null;
  let depth = 0;

  const finish = (props: Prop[]) => {
    const get = (name: string) => props.find(p => p.name === name);
    if (get("STATUS")?.value.toUpperCase() === "CANCELLED") return;
    const startProp = get("DTSTART");
    const stamp = startProp && parseStamp(startProp);
    if (!stamp) return;
    const title = unescapeText(get("SUMMARY")?.value ?? "");
    if (!title) return;
    const uid = get("UID")?.value || createHash("sha1").update(`${title}|${startProp!.value}`).digest("hex");
    const recurrenceId = get("RECURRENCE-ID");
    const { date: first, time } = localize(stamp, zone);
    const urlValue = get("URL")?.value?.trim();
    const base = {
      title,
      description: get("DESCRIPTION") ? unescapeText(get("DESCRIPTION")!.value).slice(0, 2000) || null : null,
      time,
      location: get("LOCATION") ? unescapeText(get("LOCATION")!.value) || null : null,
      url: urlValue && /^https?:\/\//i.test(urlValue) ? urlValue : null,
    };
    if (recurrenceId) {
      // A moved or edited single occurrence replaces the generated one for that day.
      const original = parseStamp(recurrenceId);
      if (original) overridden.add(`${uid}|${localize(original, zone).date.toISOString().slice(0, 10)}`);
      if (first >= windowStart && first <= windowEnd) overrides.push({ ...base, uid: `${uid}|${first.toISOString().slice(0, 10)}`, date: first });
      return;
    }
    const excluded = new Set(props.filter(p => p.name === "EXDATE").flatMap(p =>
      p.value.split(",").map(v => parseStamp({ ...p, value: v })).filter((s): s is Stamp => !!s)
        .map(s => localize(s, zone).date.toISOString().slice(0, 10))));
    for (const day of expandDays(first, get("RRULE")?.value, windowStart, windowEnd)) {
      const key = day.toISOString().slice(0, 10);
      if (excluded.has(key)) continue;
      events.push({ ...base, uid: `${uid}|${key}`, date: day });
    }
  };

  for (const line of lines) {
    const prop = parseLine(line);
    if (!prop) continue;
    if (prop.name === "BEGIN") {
      if (prop.value.toUpperCase() === "VEVENT" && depth === 0) { current = []; continue; }
      if (current) depth++;
      continue;
    }
    if (prop.name === "END") {
      if (current && depth > 0) { depth--; continue; }
      if (current && prop.value.toUpperCase() === "VEVENT") { finish(current); current = null; }
      continue;
    }
    if (current) { if (depth === 0) current.push(prop); continue; }
    if (prop.name === "X-WR-CALNAME") calendarTitle = unescapeText(prop.value) || null;
    if (prop.name === "X-WR-TIMEZONE" && !options.defaultZone) zone = prop.value.trim();
  }

  const unique = new Map<string, ImportedEvent>();
  for (const event of events) if (!overridden.has(event.uid)) unique.set(event.uid, event);
  for (const event of overrides) unique.set(event.uid, event);
  const sorted = [...unique.values()].sort((a, b) => a.date.getTime() - b.date.getTime()).slice(0, MAX_EVENTS);
  return { title: calendarTitle, kind: "ics", events: sorted };
}

// ---------- RSS / Atom ----------

const rss = new Parser({ customFields: { item: [["ev:startdate", "evStart"], ["ev:location", "evLocation"], ["xCal:dtstart", "xcalStart"]] } });

/** Imports RSS or Atom items. Uses an event date when the feed provides one, otherwise the item's published date. */
export async function parseRss(text: string, options: { now?: Date; defaultZone?: string } = {}): Promise<ParsedCalendar> {
  const now = options.now ?? new Date();
  const zone = options.defaultZone ?? "UTC";
  const feed = await rss.parseString(text);
  const windowStart = new Date(now.getTime() - 180 * DAY);
  const events: ImportedEvent[] = [];
  for (const item of feed.items ?? []) {
    const extra = item as typeof item & { evStart?: string; xcalStart?: string; evLocation?: string };
    const raw = extra.evStart || extra.xcalStart || item.isoDate || item.pubDate;
    const instant = raw ? new Date(raw) : null;
    const title = item.title?.trim();
    if (!title || !instant || Number.isNaN(instant.getTime())) continue;
    const hasEventDate = !!(extra.evStart || extra.xcalStart);
    const p = zonedParts(instant, zone);
    const date = new Date(Date.UTC(p.y, p.m - 1, p.d));
    if (date < windowStart) continue;
    const timed = hasEventDate && /T\d{2}:\d{2}/.test(raw!);
    events.push({
      uid: item.guid || item.link || createHash("sha1").update(`${title}|${raw}`).digest("hex"),
      title,
      description: (item.contentSnippet || "").trim().slice(0, 2000) || null,
      date,
      time: timed ? formatTime(p.hh, p.mm) : null,
      location: extra.evLocation?.trim() || null,
      url: item.link && /^https?:\/\//i.test(item.link) ? item.link : null,
    });
  }
  events.sort((a, b) => a.date.getTime() - b.date.getTime());
  return { title: feed.title?.trim() || null, kind: "rss", events: events.slice(0, MAX_EVENTS) };
}

/** Detects ICS, RSS/Atom or a Citizai civic feed (JSON Feed) by content. */
export async function parseCalendar(text: string, options: { now?: Date; defaultZone?: string } = {}): Promise<ParsedCalendar> {
  const head = text.slice(0, 2000);
  if (/BEGIN:VCALENDAR/i.test(head)) return parseIcs(text, options);
  if (/<(rss|feed|rdf:RDF)[\s>]/i.test(head)) return parseRss(text, options);
  if (looksLikeJsonFeed(text)) {
    const { title, kind, events } = parseCivicFeed(text, options);
    return { title, kind, events };
  }
  throw new Error("This isn't an iCalendar (.ics) file, an RSS/Atom feed or a civic feed");
}

export const jurisdictionZones: Record<string, string> = {
  us: "America/New_York", dc: "America/New_York", md: "America/New_York", va: "America/New_York",
  pr: "America/Puerto_Rico", vi: "America/St_Thomas", gu: "Pacific/Guam", mp: "Pacific/Saipan", as: "Pacific/Pago_Pago",
};

// ---------- Link safety ----------

function isPrivateAddress(address: string) {
  if (isIP(address) === 6) {
    const a = address.toLowerCase();
    if (a.startsWith("::ffff:")) return isPrivateAddress(a.slice(7));
    return a === "::1" || a === "::" || a.startsWith("fc") || a.startsWith("fd") || a.startsWith("fe80");
  }
  const [a, b] = address.split(".").map(Number);
  return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
}

/** Only public http(s) hosts; no credentials, local names or private addresses. */
export async function assertPublicUrl(raw: string, resolve: typeof lookup = lookup): Promise<URL> {
  let url: URL;
  try { url = new URL(raw.trim().replace(/^webcals?:\/\//i, "https://")); } catch { throw new Error("Enter a full link starting with https://"); }
  if (!/^https?:$/.test(url.protocol) || url.username || url.password) throw new Error("Use an http or https link");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (!host.includes(".") || /\.(local|internal|localhost)$/i.test(host)) throw new Error("That link isn't a public website");
  const addresses = isIP(host) ? [{ address: host }] : await resolve(host, { all: true });
  if (addresses.some(entry => isPrivateAddress(entry.address))) throw new Error("That link isn't a public website");
  return url;
}

