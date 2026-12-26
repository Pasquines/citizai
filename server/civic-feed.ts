import { createHash } from "node:crypto";
import type { ImportedEvent, ParsedCalendar } from "./calendar-import";

// The Citizai civic feed: a JSON Feed 1.1 (https://jsonfeed.org/version/1.1) whose items carry a `_citizai`
// extension object with the facts residents act on: what kind of item it is, when it starts or is due,
// where, and the government's own record. Newsrooms and agencies publish it at a URL; Citizai's civic
// calendar imports it like an .ics or RSS link. Spec: docs/newsrooms/civic-feed.md.

export const CIVIC_KINDS = ["meeting", "hearing", "comment_period", "deadline", "closure", "election", "notice"] as const;
export type CivicKind = typeof CIVIC_KINDS[number];

export type CivicFeedItem = {
  id: string; title: string; url: string | null; summary: string | null;
  kind: CivicKind | null; startsAt: string | null; endsAt: string | null; deadline: string | null;
  location: string | null; officialUrl: string | null; agency: string | null;
};
export type CivicFeedCheck = ParsedCalendar & { items: CivicFeedItem[]; problems: string[] };

const MAX_ITEMS = 500;
const DAY = 24 * 60 * 60 * 1000;
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
// RFC 3339 date-time with an offset or Z, as JSON Feed uses for dates.
const DATE_TIME = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;

const text = (value: unknown, max = 2000) => typeof value === "string" && value.trim() ? value.trim().replace(/\s+/g, " ").slice(0, max) : null;
const link = (value: unknown) => {
  const raw = text(value, 2000);
  if (!raw) return null;
  try { const url = new URL(raw); return /^https?:$/.test(url.protocol) ? url.href : null; } catch { return null; }
};
const validStamp = (value: string | null) => !value || DATE_ONLY.test(value) || DATE_TIME.test(value) && !Number.isNaN(Date.parse(value));

/** Is this text a JSON Feed? (Checked before parsing a calendar link as JSON.) */
export function looksLikeJsonFeed(body: string): boolean {
  return /^\s*\{/.test(body) && /"version"\s*:\s*"https:\/\/jsonfeed\.org\/version\/1(\.1)?"/.test(body.slice(0, 4000));
}

/** The day (UTC midnight) and display time for a stamp. Date-times keep the wall clock of their own offset. */
function when(stamp: string): { date: Date; time: string | null } {
  if (DATE_ONLY.test(stamp)) return { date: new Date(`${stamp}T00:00:00Z`), time: null };
  const [, y, m, d, hh, mm] = stamp.match(DATE_TIME)!;
  const hour = Number(hh);
  const time = `${hour % 12 === 0 ? 12 : hour % 12}:${mm} ${hour < 12 ? "AM" : "PM"}`;
  return { date: new Date(Date.UTC(Number(y), Number(m) - 1, Number(d))), time };
}

/** Reads a civic feed. Returns calendar events for items with a date, every item as read, and plain-language problems. */
export function parseCivicFeed(body: string, options: { now?: Date } = {}): CivicFeedCheck {
  const now = options.now ?? new Date();
  const problems: string[] = [];
  let feed: Record<string, unknown>;
  try { feed = JSON.parse(body); } catch { return { title: null, kind: "json", events: [], items: [], problems: ["This isn't valid JSON."] }; }
  if (!feed || typeof feed !== "object" || Array.isArray(feed)) return { title: null, kind: "json", events: [], items: [], problems: ["The feed must be a JSON object."] };
  if (feed.version !== "https://jsonfeed.org/version/1.1") problems.push('Set "version" to "https://jsonfeed.org/version/1.1".');
  const title = text(feed.title, 200);
  if (!title) problems.push('Add a "title" for the feed.');
  if (!Array.isArray(feed.items)) return { title, kind: "json", events: [], items: [], problems: [...problems, 'Add an "items" list.'] };

  const items: CivicFeedItem[] = [];
  const events: ImportedEvent[] = [];
  const windowStart = new Date(now.getTime() - 180 * DAY);
  (feed.items as unknown[]).slice(0, MAX_ITEMS).forEach((raw, index) => {
    const entry = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
    const civic = (entry._citizai && typeof entry._citizai === "object" ? entry._citizai : {}) as Record<string, unknown>;
    const label = `Item ${index + 1}`;
    const id = text(entry.id, 500);
    const itemTitle = text(entry.title, 300);
    if (!id) problems.push(`${label}: add an "id".`);
    if (!itemTitle) problems.push(`${label}: add a "title".`);
    const kind = text(civic.kind, 40);
    if (!entry._citizai) problems.push(`${label}: add a "_citizai" object; without it the item can't go on the calendar.`);
    else if (!kind || !(CIVIC_KINDS as readonly string[]).includes(kind)) problems.push(`${label}: "_citizai.kind" must be one of ${CIVIC_KINDS.join(", ")}.`);
    const stamps = { startsAt: text(civic.starts_at, 40), endsAt: text(civic.ends_at, 40), deadline: text(civic.deadline, 40) };
    for (const [field, value] of [["starts_at", stamps.startsAt], ["ends_at", stamps.endsAt], ["deadline", stamps.deadline]] as const) {
      if (!validStamp(value)) problems.push(`${label}: "_citizai.${field}" must be a date (2027-01-12) or a date and time with its offset (2027-01-12T18:00:00-04:00).`);
    }
    if (entry._citizai && !stamps.startsAt && !stamps.deadline) problems.push(`${label}: add "_citizai.starts_at" or "_citizai.deadline" to put it on the calendar.`);
    for (const [field, value] of [["url", entry.url], ["_citizai.official_url", civic.official_url]] as const) {
      if (value !== undefined && value !== null && !link(value)) problems.push(`${label}: "${field}" must be a full http or https link.`);
    }
    const place = (civic.location && typeof civic.location === "object" ? civic.location : {}) as Record<string, unknown>;
    const location = [text(place.name, 200), text(place.address, 300)].filter(Boolean).join(", ") || null;
    const item: CivicFeedItem = {
      id: id ?? `item-${index + 1}`, title: itemTitle ?? "", url: link(entry.url),
      summary: text(entry.content_text) ?? text(entry.summary),
      kind: kind && (CIVIC_KINDS as readonly string[]).includes(kind) ? kind as CivicKind : null,
      ...stamps, location, officialUrl: link(civic.official_url), agency: text(civic.agency, 200),
    };
    items.push(item);

    const stamp = [item.startsAt, item.deadline].find(value => value && validStamp(value));
    if (!id || !itemTitle || !item.kind || !stamp) return;
    const { date, time } = when(stamp);
    if (date < windowStart) return;
    const due = !item.startsAt && item.deadline;
    const notes = [
      item.summary,
      item.agency ? `Agency: ${item.agency}.` : null,
      item.officialUrl && item.url && item.officialUrl !== item.url ? `Official record: ${item.officialUrl}` : null,
    ].filter(Boolean).join("\n\n");
    events.push({
      uid: createHash("sha1").update(`civic|${id}`).digest("hex"),
      title: due ? `Due: ${itemTitle}` : itemTitle,
      description: notes || null,
      date, time, location,
      url: item.url ?? item.officialUrl,
    });
  });
  events.sort((a, b) => a.date.getTime() - b.date.getTime());
  return { title, kind: "json", events, items, problems };
}
