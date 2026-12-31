// @vitest-environment node
import { describe, expect, it } from "vitest";
import express from "express";
import { registerFeedCardRoutes, stateCommentPeriods, upcomingMeetings } from "./feed-cards";
import type { VaForum } from "./va-comment-forums";

const NOW = new Date("2026-12-30T17:00:00Z");
const meeting = (id: string, startsAt: string, jurisdiction = "dc") => ({
  id, title: `Meeting ${id}`, date: new Date(startsAt.slice(0, 10)), type: "Government Meeting", jurisdiction,
  url: `https://www.open-dc.gov/event/${id}`, location: "Virtual; Zoom", startsAt, endsAt: null, publicBody: "Board of Funeral Directors",
});
const forum = (id: string, closes: string): VaForum => ({
  id, kind: "Regulatory action", board: "Board for Barbers and Cosmetology", chapter: "18 VAC 41 - 20", chapterTitle: "Barbering and Cosmetology Regulations",
  subject: "Cosmetology Compact Amendment", stage: "Final", closes, url: `https://townhall.virginia.gov/L/comments.cfm?stageid=${id}`,
});

describe("meeting cards", () => {
  const events = [
    meeting("b", "2027-01-07T13:00:00-05:00"),
    meeting("a", "2027-01-06T17:00:00-05:00"),
    meeting("past", "2026-12-29T10:00:00-05:00"),
    meeting("far", "2027-02-20T10:00:00-05:00"),
    meeting("other-place", "2027-01-06T10:00:00-05:00", "va"),
    { ...meeting("not-a-meeting", "2027-01-06T10:00:00-05:00"), type: "Holiday" },
  ];
  it("list the next two weeks of a place's official meetings, soonest first, with their citiz.ai pages", () => {
    const found = upcomingMeetings("dc", events, NOW)!;
    expect(found).toMatchObject({ place: "dc", slug: "dc", timeZone: "America/New_York", source: "open-dc" });
    expect(found.meetings.map(m => m.id)).toEqual(["a", "b"]);
    expect(found.meetings[0]).toEqual({
      id: "a", title: "Meeting a", publicBody: "Board of Funeral Directors", startsAt: "2027-01-06T17:00:00-05:00", endsAt: null,
      location: "Virtual; Zoom", url: "https://www.open-dc.gov/event/a", page: "/dc/meetings/a",
    });
  });
  it("are off where Citizai reads no meeting calendar", () => {
    expect(upcomingMeetings("gu", events, NOW)).toBeNull();
  });
  it("cap the list at six", () => {
    const many = Array.from({ length: 9 }, (_, i) => meeting(`m${i}`, `2027-01-0${i + 1}T10:00:00-05:00`));
    expect(upcomingMeetings("dc", many, NOW)!.meetings).toHaveLength(6);
  });
  it("are served by place", async () => {
    const app = express();
    registerFeedCardRoutes(app, { events: () => events });
    const server = app.listen(0);
    const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
    try {
      const dc = await (await fetch(`${base}/api/feed/meetings?place=dc`)).json();
      expect(dc.meetings.length).toBeGreaterThan(0);
      expect(await (await fetch(`${base}/api/feed/meetings?place=nowhere`)).json()).toEqual({ meetings: [] });
    } finally {
      server.close();
    }
  });
});

describe("state comment periods", () => {
  it("come from Virginia's Town Hall, soonest to close first, with the forum as the place to comment", () => {
    const events = [
      { id: "vatownhall-2", title: "x", date: new Date(), type: "Deadline", jurisdiction: "va", forum: forum("2", "2027-02-10") },
      { id: "vatownhall-1", title: "x", date: new Date(), type: "Deadline", jurisdiction: "va", forum: forum("1", "2027-01-27") },
    ];
    const items = stateCommentPeriods("va", events);
    expect(items.map(i => i.id)).toEqual(["vatownhall-1", "vatownhall-2"]);
    expect(items[0]).toMatchObject({
      title: "Cosmetology Compact Amendment", kind: "Regulatory action", issuer: "Board for Barbers and Cosmetology", stage: "Final",
      summary: "18 VAC 41 - 20 Barbering and Cosmetology Regulations", commentsCloseOn: "2027-01-27",
      commentUrl: "https://townhall.virginia.gov/L/comments.cfm?stageid=1", source: "Virginia Regulatory Town Hall",
      page: "/virginia/comment-periods/vatownhall-1", timeZone: "America/New_York",
    });
    expect(stateCommentPeriods("dc", events)).toEqual([]);
    expect(stateCommentPeriods(null, events)).toEqual([]);
  });
});
