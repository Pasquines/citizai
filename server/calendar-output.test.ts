import { describe, expect, it } from "vitest";
import { CALENDAR_PLACES, calendarEvents, civicFeedDocument, icsDocument } from "./calendar-output";
import { parseCivicFeed } from "./civic-feed";
import { parseIcs } from "./calendar-import";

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
});
