import { createHash } from "node:crypto";

// DC public body meetings, from the central meeting calendar of DC's Office of Open Government
// (open-dc.gov), where DC boards and commissions post their meetings under the Open Meetings Act.
// Each meeting keeps its title, public body, time and location as posted, and links to its own
// page on open-dc.gov. Nothing is added or rewritten.
//
// open-dc.gov's robots.txt asks for a 10-second crawl delay and doesn't exclude these pages, so
// pages are read one at a time, 10 seconds apart, in the background, a few times a day.

export const OPEN_DC = "https://www.open-dc.gov";
export const OPEN_DC_MEETINGS = `${OPEN_DC}/public-bodies/meetings`;
const USER_AGENT = "Citizai/1.0 (+https://citiz.ai; civic calendar)";
const CRAWL_DELAY_MS = 10_000;
const PAGES = 5; // 10 meetings a page, soonest first
const REFRESH_MS = 6 * 60 * 60 * 1000;
const ZONE = "America/New_York";

export type DcMeeting = {
  path: string;
  title: string;
  publicBody: string | null;
  start: string;
  end: string | null;
  location: string | null;
  url: string;
};

type Fetch = typeof fetch;

const NAMED: Record<string, string> = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " ", ndash: "–", mdash: "—", rsquo: "’", lsquo: "‘" };
const decode = (text: string) => text
  .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
  .replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(Number(dec)))
  .replace(/&([a-z]+);/gi, (whole, name: string) => NAMED[name] ?? whole);
const text = (html: string | undefined) => html == null ? "" : decode(html.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
const field = (row: string, name: string) =>
  row.match(new RegExp(`views-field-${name}[^"]*"[\\s\\S]*?<(?:span|h3) class="field-content">([\\s\\S]*?)</(?:span|h3)>\\s*</div>`))?.[1];
const validIso = (value: string | undefined) => value && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) ? value : null;

/** The meetings listed on one page of open-dc.gov's "Upcoming Public Body Meetings". */
export function parseOpenDcMeetings(html: string): DcMeeting[] {
  const rows = html.split(/<div class="views-row[ "]/).slice(1);
  const meetings: DcMeeting[] = [];
  for (const row of rows) {
    const link = row.match(/<h3 class="field-content"><a href="([^"]+)">([\s\S]*?)<\/a>/);
    const start = validIso(row.match(/class="date-display-(?:start|single)"[^>]*\scontent="([^"]+)"/)?.[1]);
    if (!link || !start) continue;
    let url: URL;
    try { url = new URL(decode(link[1]), OPEN_DC); } catch { continue; }
    if (url.hostname !== "www.open-dc.gov" && url.hostname !== "open-dc.gov") continue;
    const title = text(link[2]);
    if (!title) continue;
    meetings.push({
      path: url.pathname,
      title,
      publicBody: text(field(row, "field-public-body")) || null,
      start,
      end: validIso(row.match(/class="date-display-end"[^>]*\scontent="([^"]+)"/)?.[1]),
      location: text(field(row, "field-event-place")) || null,
      url: `${OPEN_DC}${url.pathname}`,
    });
  }
  return meetings;
}

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/** Reads the first few pages, one at a time, waiting out the crawl delay between them. */
export async function loadDcMeetings(fetchImpl: Fetch = fetch, wait: (ms: number) => Promise<unknown> = sleep, pages = PAGES): Promise<DcMeeting[]> {
  const seen = new Set<string>();
  const out: DcMeeting[] = [];
  for (let page = 0; page < pages; page++) {
    if (page > 0) await wait(CRAWL_DELAY_MS);
    const url = page === 0 ? OPEN_DC_MEETINGS : `${OPEN_DC_MEETINGS}?page=${page}`;
    const response = await fetchImpl(url, { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(20_000) });
    if (!response.ok) {
      if (page === 0) throw new Error(`${url} returned ${response.status}`);
      break; // keep what the earlier pages gave
    }
    const found = parseOpenDcMeetings(await response.text());
    if (!found.length) break;
    for (const meeting of found) {
      const key = `${meeting.path}|${meeting.start}`;
      if (!seen.has(key)) { seen.add(key); out.push(meeting); }
    }
  }
  return out;
}

let snapshot: { fetchedAt: number; meetings: DcMeeting[] } | null = null;
let refreshing: Promise<void> | null = null;

/** Replaces the stored meetings with a fresh read. A failed read keeps the last good one. */
export function refreshDcMeetings(fetchImpl: Fetch = fetch, wait?: (ms: number) => Promise<unknown>): Promise<void> {
  refreshing ??= loadDcMeetings(fetchImpl, wait)
    .then(meetings => { snapshot = { fetchedAt: Date.now(), meetings }; })
    .catch(error => { console.warn(`DC public meetings: ${error instanceof Error ? error.message : error}`); })
    .finally(() => { refreshing = null; });
  return refreshing;
}

/** Reads on server start and every six hours after. Off in tests. */
export function scheduleDcMeetingRefresh() {
  if (process.env.NODE_ENV === "test" || process.env.VITEST) return;
  void refreshDcMeetings();
  setInterval(() => { void refreshDcMeetings(); }, REFRESH_MS).unref();
}

/** Whether open-dc.gov's calendar has been read since the server started. False while the site can't be reached. */
export function dcMeetingsRead() { return snapshot !== null; }

export function setDcMeetingsForTest(meetings: DcMeeting[] | null) {
  snapshot = meetings ? { fetchedAt: Date.now(), meetings } : null;
}

const partsIn = (iso: string) => {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", {
    timeZone: ZONE, year: "numeric", month: "2-digit", day: "2-digit", hour: "numeric", minute: "2-digit", hour12: true,
  }).formatToParts(new Date(iso)).map(part => [part.type, part.value]));
  return { ymd: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute} ${parts.dayPeriod?.toUpperCase()}` };
};

export type MeetingEvent = {
  id: string; title: string; description: string | null; date: Date; time: string | null; location: string | null;
  type: "Government Meeting"; url: string; jurisdiction: "dc"; isNational: false;
  /** As posted on open-dc.gov, for the public meeting pages. */
  startsAt: string; endsAt: string | null; publicBody: string | null;
};

/** Upcoming DC meetings as civic calendar events: dated by their day in DC, with the posted start and end times. */
export function dcMeetingEvents(now = new Date()): MeetingEvent[] {
  if (!snapshot) return [];
  const today = partsIn(now.toISOString()).ymd;
  return snapshot.meetings.flatMap(meeting => {
    const start = partsIn(meeting.start);
    if (start.ymd < today) return [];
    const end = meeting.end ? partsIn(meeting.end) : null;
    const time = end && end.ymd === start.ymd ? `${start.time} – ${end.time}` : start.time;
    const [year, month, day] = start.ymd.split("-").map(Number);
    return [{
      id: `opendc-${createHash("sha1").update(`${meeting.path}|${meeting.start}`).digest("hex").slice(0, 16)}`,
      title: meeting.title,
      description: meeting.publicBody ? `Public body: ${meeting.publicBody}. From the DC Office of Open Government's meeting calendar.` : "From the DC Office of Open Government's meeting calendar.",
      date: new Date(Date.UTC(year, month - 1, day)),
      time,
      location: meeting.location,
      type: "Government Meeting" as const,
      url: meeting.url,
      jurisdiction: "dc" as const,
      isNational: false as const,
      startsAt: meeting.start,
      endsAt: meeting.end,
      publicBody: meeting.publicBody,
    }];
  });
}
