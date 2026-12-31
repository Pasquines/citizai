import { describe, expect, it } from "vitest";
import { CALENDAR_PLACES, calendarEvents, civicFeedDocument, icsDocument } from "./calendar-output";
import { parseCivicFeed } from "./civic-feed";
import { parseIcs } from "./calendar-import";
import { setDcMeetingsForTest } from "./dc-public-meetings";
import { setVaForumsForTest } from "./va-comment-forums";

const now = new Date("2026-12-26T12:00:00Z");
const pr = CALENDAR_PLACES.find(p => p.code === "pr")!;

describe("public civic calendars", () => {
  it("a place's calendar has its own dates and national ones, never another place's", () => {
    const events = calendarEvents("pr", now);
    expect(events.some(e => e.title === "Día de Reyes" && e.date.toISOString().startsWith("2027-01-06"))).toBe(true);
    expect(events.some(e => e.jurisdiction === "us")).toBe(true);
    expect(events.some(e => e.jurisdiction === "md")).toBe(false);
    expect(calendarEvents("us", now).every(e => e.jurisdiction === "us")).toBe(true);
    expect(events.every(e => e.date >= new Date("2026-11-26T00:00:00Z"))).toBe(true);
  });

  it("writes iCalendar that calendar apps (and Citizai's own importer) can read", () => {
    const ics = icsDocument(pr, calendarEvents("pr", now), now);
    expect(ics.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    for (const line of ics.split("\r\n")) expect(Buffer.byteLength(line, "utf8")).toBeLessThanOrEqual(75);
    expect(ics).toContain("DTSTART;VALUE=DATE:20270106");
    const parsed = parseIcs(ics, { now, defaultZone: "America/Puerto_Rico" });
    const reyes = parsed.events.find(e => e.title === "Día de Reyes");
    expect(reyes?.date.toISOString().slice(0, 10)).toBe("2027-01-06");
    expect(reyes?.description).toContain("Act No. 3 of March 27, 1931");
    expect(parsed.title).toBe("Citizai: Puerto Rico civic calendar");
  });

  it("writes a civic feed that passes Citizai's own checker with no problems", () => {
    const feed = civicFeedDocument(pr, calendarEvents("pr", now));
    const check = parseCivicFeed(JSON.stringify(feed), { now });
    expect(check.problems).toEqual([]);
    expect(check.events.length).toBe(feed.items.length);
    const reyes = feed.items.find(item => item.title === "Día de Reyes")!;
    expect(reyes._citizai).toMatchObject({ kind: "notice", starts_at: "2027-01-06", official_url: "https://bvirtualogp.pr.gov/ogp/Bvirtual/leyesreferencia/PDF/3-1931.pdf" });
    expect(new Set(feed.items.map(item => item.id)).size).toBe(feed.items.length);
  });

  it("labels comment periods by their closing day and gives meetings their posted times", () => {
    setDcMeetingsForTest([{ path: "/meeting/x", title: "Zoning Commission hearing", publicBody: "Zoning Commission", start: "2027-01-07T18:30:00-05:00", end: "2027-01-07T21:00:00-05:00", location: "441 4th St NW", url: "https://www.open-dc.gov/meeting/x" }]);
    setVaForumsForTest([{ id: "stageid=1", kind: "Regulatory action", board: "Board of Health", chapter: "12 VAC 5 - 10", chapterTitle: "Rules", subject: "Food code", stage: "Proposed", closes: "2027-01-15", url: "https://townhall.virginia.gov/L/comments.cfm?stageid=1" }]);
    try {
      const dcFeed = civicFeedDocument(CALENDAR_PLACES.find(p => p.code === "dc")!, calendarEvents("dc", now));
      expect(dcFeed.items.find(i => i.title === "Zoning Commission hearing")!._citizai).toMatchObject({
        kind: "meeting", starts_at: "2027-01-07T18:30:00-05:00", ends_at: "2027-01-07T21:00:00-05:00", location: { name: "441 4th St NW" }, agency: "Zoning Commission" });
      const vaFeed = civicFeedDocument(CALENDAR_PLACES.find(p => p.code === "va")!, calendarEvents("va", now));
      const forum = vaFeed.items.find(i => i.title === "Public comment closes: Food code")!;
      expect(forum._citizai).toMatchObject({ kind: "comment_period", deadline: "2027-01-15", agency: "Board of Health" });
      expect(forum._citizai).not.toHaveProperty("starts_at");
      expect(parseCivicFeed(JSON.stringify(vaFeed), { now }).problems).toEqual([]);
    } finally {
      setDcMeetingsForTest(null);
      setVaForumsForTest(null);
    }
  });
});
