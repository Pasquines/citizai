import type { Express } from "express";
import { officialEvents } from "./official-events";
import type { CommentOpportunity } from "./public-records";
import type { VaForum } from "./va-comment-forums";
import { PLACES, PUBLIC_PLACES } from "@shared/places";
import { jurisdictions, type Jurisdiction } from "@shared/legislation";
import type { FeedMeetings } from "@shared/feed-cards";

// Data for the interactive feed cards: upcoming public meetings from the official calendars a place uses
// (open-dc.gov for DC), and state public comment periods (Virginia Regulatory Town Hall) alongside the
// Federal Register ones. Read from memory (official-events.ts refreshes it); no AI, nothing rewritten.

type OfficialEvent = {
  id: string; title: string; date: Date; type: string; url?: string | null; jurisdiction?: string | null; location?: string | null;
  startsAt?: string; endsAt?: string | null; publicBody?: string | null; forum?: VaForum;
};

const MEETING_DAYS = 14;
const MEETING_LIMIT = 6;
const STATE_COMMENT_LIMIT = 4;
const DAY_MS = 86_400_000;

const pagePath = (slug: string, section: "meetings" | "comment-periods", id: string) => `/${slug}/${section}/${encodeURIComponent(id)}`;

/** The next public meetings in a place, soonest first: the next two weeks, at most six. Null where Citizai reads no meeting calendar. */
export function upcomingMeetings(code: Jurisdiction, events: OfficialEvent[], now = new Date()): FeedMeetings | null {
  const place = PLACES.find(p => p.code === code);
  const calendar = place && "official" in place.calendar ? place.calendar.official?.find(id => id === "open-dc") : undefined;
  if (!place || !calendar) return null;
  const until = now.getTime() + MEETING_DAYS * DAY_MS;
  const meetings = events
    .filter(e => e.jurisdiction === code && e.type === "Government Meeting" && e.startsAt && e.url)
    .filter(e => { const start = Date.parse(e.startsAt!); return start >= now.getTime() - 3_600_000 && start <= until; })
    .sort((a, b) => Date.parse(a.startsAt!) - Date.parse(b.startsAt!))
    .slice(0, MEETING_LIMIT)
    .map(e => ({
      id: e.id, title: e.title, publicBody: e.publicBody ?? null, startsAt: e.startsAt!, endsAt: e.endsAt ?? null,
      location: e.location ?? null, url: e.url!, page: pagePath(place.slug, "meetings", e.id),
    }));
  return { place: code, slug: place.slug, timeZone: place.timeZone, name: place.name, source: calendar, meetings };
}

export type FeedComment = CommentOpportunity & {
  /** Who runs the comment period, when it isn't the Federal Register. */
  source?: string; stage?: string | null;
  /** Its page on citiz.ai, for sharing. */
  page?: string;
  /** The deadline's time zone, for reminders. */
  timeZone?: string;
};

/** A place's own open comment periods (Virginia's Town Hall forums), soonest to close first, at most four. */
export function stateCommentPeriods(code: Jurisdiction | null, events: OfficialEvent[]): FeedComment[] {
  const place = code ? PUBLIC_PLACES.find(p => p.code === code) : undefined;
  if (!place) return [];
  return events
    .filter((e): e is OfficialEvent & { forum: VaForum } => e.jurisdiction === code && !!e.forum)
    .sort((a, b) => a.forum.closes.localeCompare(b.forum.closes))
    .slice(0, STATE_COMMENT_LIMIT)
    .map(({ id, forum }) => ({
      id,
      title: forum.subject ?? forum.chapterTitle ?? forum.kind,
      kind: forum.kind,
      summary: forum.chapter ? [forum.chapter, forum.chapterTitle].filter(Boolean).join(" ") : null,
      date: null,
      issuer: forum.board,
      commentsCloseOn: forum.closes,
      reference: forum.chapter,
      url: forum.url,
      commentUrl: forum.url,
      source: "Virginia Regulatory Town Hall",
      stage: forum.stage,
      page: pagePath(place.slug, "comment-periods", id),
      timeZone: place.timeZone,
    }));
}

export function registerFeedCardRoutes(app: Express, deps: { events?: (now: Date) => OfficialEvent[] } = {}) {
  const events = deps.events ?? (officialEvents as (now: Date) => OfficialEvent[]);
  app.get("/api/feed/meetings", (req, res) => {
    const place = typeof req.query.place === "string" && (jurisdictions as readonly string[]).includes(req.query.place) ? req.query.place as Jurisdiction : null;
    const now = new Date();
    const found = place ? upcomingMeetings(place, events(now), now) : null;
    res.set("Cache-Control", "private, max-age=600").json(found ?? { meetings: [] });
  });
}
