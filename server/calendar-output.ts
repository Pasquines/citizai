import { createHash } from "node:crypto";
import type { Express } from "express";
import { starterEvents } from "./civic-starter-events";
import { officialEvents } from "./official-events";
const SITE = "https://citiz.ai";

// Citizai's civic calendar as public feeds: federal and local dates (holidays, legislative sessions,
// elections, deadlines), each with the official source it comes from. The same computed dates the app's
// calendar shows; readers' own and shared events are never included. Two formats per place:
// iCalendar (.ics), for calendar apps, and the Citizai civic feed (.json, a JSON Feed), for newsrooms.

export const CALENDAR_PLACES: Array<{ code: string; slug: string; name: string }> = [
  { code: "us", slug: "national", name: "United States (national dates only)" },
  { code: "dc", slug: "dc", name: "Washington, DC" },
  { code: "md", slug: "maryland", name: "Maryland" },
  { code: "va", slug: "virginia", name: "Virginia" },
  { code: "pr", slug: "puerto-rico", name: "Puerto Rico" },
  { code: "vi", slug: "us-virgin-islands", name: "US Virgin Islands" },
  { code: "gu", slug: "guam", name: "Guam" },
  { code: "mp", slug: "northern-mariana-islands", name: "Northern Mariana Islands" },
  { code: "as", slug: "american-samoa", name: "American Samoa" },
];

type FeedEvent = {
  id: string; title: string; description: string | null; date: Date; time: string | null; url: string | null; type: string; jurisdiction: string | null;
  /** Posted times and details, where an official calendar gives them (DC meetings), and whether it's a public comment period. */
  startsAt?: string | null; endsAt?: string | null; location?: string | null; agency?: string | null; commentPeriod?: boolean;
};

/** The place's own dates plus national ones; "national" is national dates only. Upcoming and the last 30 days. */
export function calendarEvents(code: string, now = new Date()): FeedEvent[] {
  const since = new Date(now.getTime() - 30 * 86_400_000);
  return [...starterEvents(now), ...officialEvents(now)]
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .filter(event => event.date >= since)
    .filter(event => event.jurisdiction === code || event.jurisdiction === "us" || (code !== "us" && event.isNational))
    .map(event => {
      const posted = event as typeof event & { startsAt?: string; endsAt?: string | null; publicBody?: string | null; forum?: { board: string | null } };
      return {
        id: event.id, title: event.title, description: event.description ?? null, date: event.date, time: event.time ?? null,
        url: event.url ?? null, type: event.type, jurisdiction: event.jurisdiction ?? null,
        startsAt: posted.startsAt ?? null, endsAt: posted.endsAt ?? null, location: event.location ?? null,
        agency: posted.publicBody ?? posted.forum?.board ?? null, commentPeriod: !!posted.forum,
      };
    });
}

const ymd = (date: Date) => date.toISOString().slice(0, 10);
const icsText = (text: string) => text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
/** RFC 5545 lines are at most 75 octets; longer ones continue on lines starting with a space. */
function fold(line: string): string {
  const bytes = Buffer.from(line, "utf8");
  if (bytes.length <= 75) return line;
  const parts: string[] = [];
  let start = 0;
  while (start < bytes.length) {
    let end = Math.min(start + (parts.length ? 74 : 75), bytes.length);
    while (end < bytes.length && (bytes[end] & 0xc0) === 0x80) end--; // don't split a UTF-8 character
    parts.push(bytes.subarray(start, end).toString("utf8"));
    start = end;
  }
  return parts.join("\r\n ");
}

export function icsDocument(place: { slug: string; name: string }, events: FeedEvent[], now = new Date()): string {
  const stamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Citizai//Civic calendar//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    `X-WR-CALNAME:${icsText(`Citizai: ${place.name} civic calendar`)}`,
    `X-WR-CALDESC:${icsText("Civic dates from Citizai, each with its official source. Informational: confirm deadlines with the source.")}`,
    "X-PUBLISHED-TTL:PT12H",
  ];
  for (const event of events) {
    const end = new Date(event.date.getTime() + 86_400_000);
    const notes = [event.time ? `Time: ${event.time}` : null, event.description, event.url ? `Source: ${event.url}` : null].filter(Boolean).join("\n\n");
    lines.push(
      "BEGIN:VEVENT",
      `UID:${event.id}@citiz.ai`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${ymd(event.date).replace(/-/g, "")}`,
      `DTEND;VALUE=DATE:${ymd(end).replace(/-/g, "")}`,
      `SUMMARY:${icsText(event.title)}`,
      ...(notes ? [`DESCRIPTION:${icsText(notes)}`] : []),
      ...(event.url ? [`URL:${event.url}`] : []),
      `CATEGORIES:${icsText(event.type)}`,
      "TRANSP:TRANSPARENT",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}

const KIND: Array<[RegExp, string]> = [
  [/election/i, "election"], [/holiday/i, "notice"], [/meeting|session|legislat/i, "meeting"], [/deadline/i, "deadline"],
];
const civicKind = (type: string) => KIND.find(([pattern]) => pattern.test(type))?.[1] ?? "notice";

/** The same dates as a Citizai civic feed (docs/newsrooms/civic-feed.md), so other apps can import them. */
export function civicFeedDocument(place: { slug: string; name: string }, events: FeedEvent[]) {
  return {
    version: "https://jsonfeed.org/version/1.1",
    title: `Citizai: ${place.name} civic calendar`,
    home_page_url: `${SITE}/`,
    feed_url: `${SITE}/feeds/calendar/${place.slug}.json`,
    description: "Civic dates from Citizai, each with its official source. Informational: confirm deadlines with the source.",
    items: events.map(event => ({
      id: `${SITE}/feeds/calendar/${place.slug}#${createHash("sha1").update(event.id).digest("hex").slice(0, 16)}`,
      title: event.title,
      ...(event.url ? { url: event.url } : {}),
      ...(event.description ? { content_text: event.description } : {}),
      _citizai: {
        kind: event.commentPeriod ? "comment_period" : civicKind(event.type),
        // A comment period is due the day it closes; everything else starts on its date, at the posted time when there is one.
        ...(event.commentPeriod ? { deadline: ymd(event.date) } : { starts_at: event.startsAt ?? ymd(event.date) }),
        ...(event.endsAt ? { ends_at: event.endsAt } : {}),
        ...(event.location ? { location: { name: event.location } } : {}),
        ...(event.agency ? { agency: event.agency } : {}),
        ...(event.url ? { official_url: event.url } : {}),
      },
    })),
  };
}

export function registerCalendarOutput(app: Express) {
  const find = (slug: string) => CALENDAR_PLACES.find(place => place.slug === slug);
  app.get("/feeds/calendar/:place.ics", (req, res) => {
    const place = find(req.params.place);
    if (!place) return res.status(404).type("text/plain").send("No calendar for that place. See /feeds for the list.");
    res.type("text/calendar; charset=utf-8").set("Cache-Control", "public, max-age=3600")
      .set("Content-Disposition", `inline; filename="citizai-${place.slug}.ics"`)
      .send(icsDocument(place, calendarEvents(place.code)));
  });
  app.get("/feeds/calendar/:place.json", (req, res) => {
    const place = find(req.params.place);
    if (!place) return res.status(404).json({ error: "No calendar for that place. See /feeds for the list." });
    res.type("application/feed+json; charset=utf-8").set("Cache-Control", "public, max-age=3600")
      .send(JSON.stringify(civicFeedDocument(place, calendarEvents(place.code)), null, 2));
  });
}
