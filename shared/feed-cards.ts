// Interactive feed cards (meetings, public comment periods): reminder times, calendar files and the
// text handed to a reader's own AI. Everything here is built from the source's own fields (title,
// times, place, links). Nothing is written by AI.

import type { Jurisdiction } from "./legislation";

/** An upcoming public meeting as an official calendar posted it (open-dc.gov for DC). */
export type FeedMeeting = {
  id: string;
  title: string;
  publicBody: string | null;
  /** ISO 8601 with the posted offset. */
  startsAt: string;
  endsAt: string | null;
  location: string | null;
  /** The meeting's page on the official calendar. */
  url: string;
  /** Its page on citiz.ai (/dc/meetings/…), for sharing. */
  page: string;
};

export type FeedMeetings = {
  place: Jurisdiction;
  slug: string;
  timeZone: string;
  name: { en: string; es: string };
  /** Which official calendar these come from, e.g. "open-dc". */
  source: string;
  meetings: FeedMeeting[];
};

export type Lang = "en" | "es";

const DAY_MS = 86_400_000;

/** The calendar day (YYYY-MM-DD) of an instant in a time zone. */
export function ymdIn(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

/** Whole days from one calendar day to another. */
export const daysBetween = (fromYmd: string, toYmd: string) =>
  Math.round((Date.parse(`${toYmd}T00:00:00Z`) - Date.parse(`${fromYmd}T00:00:00Z`)) / DAY_MS);

/** The day before or after a calendar day. */
export function shiftYmd(ymd: string, days: number): string {
  return new Date(Date.parse(`${ymd}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

function offsetMs(instant: number, timeZone: string) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", {
    timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
  }).formatToParts(new Date(instant)).map(part => [part.type, part.value]));
  const asUtc = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour) % 24, Number(parts.minute), Number(parts.second));
  return asUtc - Math.floor(instant / 1000) * 1000;
}

/** A wall-clock time on a day in a time zone, as an instant ("7:00 AM on Jan 6 in Washington"). */
export function zonedInstant(ymd: string, hour: number, minute: number, timeZone: string): Date {
  const [y, m, d] = ymd.split("-").map(Number);
  const wall = Date.UTC(y, m - 1, d, hour, minute);
  let guess = wall - offsetMs(wall, timeZone);
  guess = wall - offsetMs(guess, timeZone); // settles across daylight saving changes
  return new Date(guess);
}

export type ReminderChoice = "day-before" | "morning-of" | "hour-before" | "week-before" | "last-day";
export type ReminderOption = { id: ReminderChoice; at: Date };

export const REMINDER_LABELS: Record<ReminderChoice, Record<Lang, string>> = {
  "day-before": { en: "The day before", es: "El día antes" },
  "morning-of": { en: "That morning", es: "Esa mañana" },
  "hour-before": { en: "An hour before", es: "Una hora antes" },
  "week-before": { en: "A week before it closes", es: "Una semana antes del cierre" },
  "last-day": { en: "On the last day", es: "El último día" },
};

const MORNING = 7; // meetings: 7 a.m. where the meeting is
const DEADLINE_HOUR = 9; // deadlines: 9 a.m.

/** When a reader can be reminded of a meeting: the day before and that morning at 7, or an hour before. Only times still ahead. */
export function meetingReminders(startsAt: string, timeZone: string, now = new Date()): ReminderOption[] {
  const start = new Date(startsAt);
  if (Number.isNaN(start.getTime())) return [];
  const day = ymdIn(start, timeZone);
  const options: ReminderOption[] = [
    { id: "day-before", at: zonedInstant(shiftYmd(day, -1), MORNING, 0, timeZone) },
    { id: "morning-of", at: zonedInstant(day, MORNING, 0, timeZone) },
    { id: "hour-before", at: new Date(start.getTime() - 3_600_000) },
  ];
  // "That morning" only when the meeting starts well after 7.
  return options.filter(o => o.at > now && o.at.getTime() <= start.getTime() - (o.id === "morning-of" ? 2 * 3_600_000 : 0));
}

/** When a reader can be reminded of a comment deadline: a week before, the day before or the last day, at 9. Only times still ahead. */
export function deadlineReminders(closesOn: string, timeZone: string, now = new Date()): ReminderOption[] {
  const day = closesOn.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return [];
  return ([
    { id: "week-before", at: zonedInstant(shiftYmd(day, -7), DEADLINE_HOUR, 0, timeZone) },
    { id: "day-before", at: zonedInstant(shiftYmd(day, -1), DEADLINE_HOUR, 0, timeZone) },
    { id: "last-day", at: zonedInstant(day, DEADLINE_HOUR, 0, timeZone) },
  ] as ReminderOption[]).filter(o => o.at > now);
}

const locale = (lang: Lang) => lang === "es" ? "es-US" : "en-US";

/** "Wed, Jan 6, 7:00 AM EST", in the given time zone. */
export function formatMoment(at: Date, timeZone: string, lang: Lang) {
  return at.toLocaleString(locale(lang), { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone, timeZoneName: "short" });
}

/** "5:00 – 8:00 PM EST" (or just the start), in the meeting's time zone. */
export function formatMeetingTime(meeting: Pick<FeedMeeting, "startsAt" | "endsAt">, timeZone: string, lang: Lang) {
  const start = new Date(meeting.startsAt);
  const end = meeting.endsAt ? new Date(meeting.endsAt) : null;
  const format = new Intl.DateTimeFormat(locale(lang), { hour: "numeric", minute: "2-digit", timeZone, timeZoneName: "short" });
  if (end && !Number.isNaN(end.getTime()) && end > start && ymdIn(end, timeZone) === ymdIn(start, timeZone)) {
    try { return format.formatRange(start, end); } catch { /* older engines */ }
    return `${format.format(start)} – ${format.format(end)}`;
  }
  return format.format(start);
}

/** "Wednesday, January 6", in the given time zone. */
export function formatDay(at: Date, timeZone: string, lang: Lang) {
  return at.toLocaleDateString(locale(lang), { weekday: "long", month: "long", day: "numeric", timeZone });
}

/** "Today", "Tomorrow", "In 7 days". */
export function relativeDay(targetYmd: string, todayYmd: string, lang: Lang) {
  const days = daysBetween(todayYmd, targetYmd);
  if (days <= 0) return lang === "es" ? "Hoy" : "Today";
  if (days === 1) return lang === "es" ? "Mañana" : "Tomorrow";
  return lang === "es" ? `En ${days} días` : `In ${days} days`;
}

// ── Calendar files (RFC 5545) ─────────────────────────────────────────────────

export type CalendarFileEvent = {
  uid: string;
  title: string;
  description?: string | null;
  location?: string | null;
  url?: string | null;
  /** A timed event (ISO instants) or an all-day one (YYYY-MM-DD). */
  start: { at: string; end?: string | null } | { day: string };
};

const icsText = (text: string) => text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const icsStamp = (date: Date) => date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

/** Lines are at most 75 octets; longer ones continue on lines starting with a space. */
function fold(line: string): string {
  const out: string[] = [];
  let current = "";
  let bytes = 0;
  for (const char of line) {
    const size = new TextEncoder().encode(char).length;
    if (bytes + size > (out.length ? 74 : 75)) { out.push(current); current = ""; bytes = 0; }
    current += char;
    bytes += size;
  }
  out.push(current);
  return out.join("\r\n ");
}

/** One event as an .ics file, with an alarm at the time the reader chose. */
export function icsEvent(event: CalendarFileEvent, alarmAt?: Date | null, now = new Date()): string {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Citizai//Feed cards//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "BEGIN:VEVENT",
    `UID:${event.uid}@citiz.ai`, `DTSTAMP:${icsStamp(now)}`];
  if ("day" in event.start) {
    lines.push(`DTSTART;VALUE=DATE:${event.start.day.replace(/-/g, "")}`, `DTEND;VALUE=DATE:${shiftYmd(event.start.day, 1).replace(/-/g, "")}`);
  } else {
    const start = new Date(event.start.at);
    const end = event.start.end ? new Date(event.start.end) : new Date(start.getTime() + 3_600_000);
    lines.push(`DTSTART:${icsStamp(start)}`, `DTEND:${icsStamp(end > start ? end : new Date(start.getTime() + 3_600_000))}`);
  }
  lines.push(`SUMMARY:${icsText(event.title)}`);
  if (event.description) lines.push(`DESCRIPTION:${icsText(event.description)}`);
  if (event.location) lines.push(`LOCATION:${icsText(event.location)}`);
  if (event.url) lines.push(`URL:${event.url}`);
  if (alarmAt) lines.push("BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${icsText(event.title)}`, `TRIGGER;VALUE=DATE-TIME:${icsStamp(alarmAt)}`, "END:VALARM");
  lines.push("END:VEVENT", "END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}

/** A safe file name for a calendar file. */
export const icsFileName = (title: string) => `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "event"}.ics`;

// ── What a reader's own AI gets ──────────────────────────────────────────────

/** A meeting, in the source's words, with a request. The reader can edit it before it opens. */
export function meetingQuestion(meeting: FeedMeeting, when: string, lang: Lang) {
  return (lang === "es" ? [
    meeting.publicBody ? `${meeting.publicBody} publicó esta reunión pública: "${meeting.title}"` : `Reunión pública: "${meeting.title}"`,
    `Cuándo: ${when}`,
    meeting.location && `Dónde: ${meeting.location}`,
    `Página de la reunión: ${meeting.url}`,
    "",
    "Ayúdame a prepararme: qué hace este organismo, cómo asistir o verla, y cómo hablar o enviar comentarios por escrito.",
  ] : [
    meeting.publicBody ? `${meeting.publicBody} posted this public meeting: "${meeting.title}"` : `Public meeting: "${meeting.title}"`,
    `When: ${when}`,
    meeting.location && `Where: ${meeting.location}`,
    `Meeting page: ${meeting.url}`,
    "",
    "Help me get ready for it: what this body does, how to attend or watch, and how to speak or send written comments.",
  ]).filter((line): line is string => typeof line === "string").join("\n");
}
