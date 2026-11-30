import { describe, expect, it } from "vitest";
import { assertPublicUrl, expandDays, parseCalendar, parseIcs } from "./calendar-import";

const now = new Date("2026-11-30T12:00:00Z");
const day = (s: string) => new Date(`${s}T00:00:00Z`);

describe("parseIcs", () => {
  it("reads all-day, zoned and UTC events with folded lines and escapes", () => {
    const ics = [
      "BEGIN:VCALENDAR", "X-WR-CALNAME:Council hearings", "X-WR-TIMEZONE:America/Puerto_Rico",
      "BEGIN:VEVENT", "UID:a", "DTSTART;VALUE=DATE:20270111", "SUMMARY:Session opens", "END:VEVENT",
      "BEGIN:VEVENT", "UID:b", "DTSTART;TZID=America/New_York:20270115T100000", "SUMMARY:Hearing\\, budget",
      "DESCRIPTION:Line one\\nline", "  two", "LOCATION:Room 500", "URL:https://example.gov/h", "END:VEVENT",
      "BEGIN:VEVENT", "UID:c", "DTSTART:20270120T020000Z", "SUMMARY:Late meeting", "END:VEVENT",
      "BEGIN:VEVENT", "UID:d", "DTSTART:20270121T020000Z", "STATUS:CANCELLED", "SUMMARY:Cancelled", "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    const parsed = parseIcs(ics, { now });
    expect(parsed.title).toBe("Council hearings");
    expect(parsed.events.map(e => [e.title, e.date.toISOString().slice(0, 10), e.time])).toEqual([
      ["Session opens", "2027-01-11", null],
      ["Hearing, budget", "2027-01-15", "10:00 AM"],
      // 02:00 UTC is 10:00 PM the day before in Puerto Rico.
      ["Late meeting", "2027-01-19", "10:00 PM"],
    ]);
    expect(parsed.events[1]).toMatchObject({ description: "Line one\nline two", location: "Room 500", url: "https://example.gov/h" });
  });

  it("expands simple weekly rules, honors EXDATE and RECURRENCE-ID overrides", () => {
    const ics = [
      "BEGIN:VCALENDAR",
      "BEGIN:VEVENT", "UID:w", "DTSTART;VALUE=DATE:20261202", "RRULE:FREQ=WEEKLY;COUNT=4", "EXDATE;VALUE=DATE:20261209", "SUMMARY:Weekly", "END:VEVENT",
      "BEGIN:VEVENT", "UID:w", "RECURRENCE-ID;VALUE=DATE:20261216", "DTSTART;VALUE=DATE:20261217", "SUMMARY:Weekly (moved)", "END:VEVENT",
      "END:VCALENDAR",
    ].join("\n");
    const days = parseIcs(ics, { now }).events.map(e => `${e.date.toISOString().slice(0, 10)} ${e.title}`);
    expect(days).toEqual(["2026-12-02 Weekly", "2026-12-17 Weekly (moved)", "2026-12-23 Weekly"]);
  });

  it("keeps only the first date for rules it can't expand", () => {
    expect(expandDays(day("2027-01-11"), "FREQ=MONTHLY;BYDAY=2MO", day("2026-01-01"), day("2028-01-01"))).toEqual([day("2027-01-11")]);
  });

  it("rejects non-calendar text", async () => {
    await expect(parseCalendar("<html></html>")).rejects.toThrow(/isn't an iCalendar/);
  });
});

describe("RSS", () => {
  it("uses event dates when present, otherwise the published date", async () => {
    const rss = `<?xml version="1.0"?><rss version="2.0" xmlns:ev="http://purl.org/rss/1.0/modules/event/"><channel><title>Meetings</title>
      <item><title>Board meeting</title><link>https://example.gov/m1</link><ev:startdate>2027-02-03T18:00:00-05:00</ev:startdate><ev:location>City Hall</ev:location><pubDate>Mon, 30 Nov 2026 10:00:00 GMT</pubDate></item>
      <item><title>Notice posted</title><link>https://example.gov/n</link><pubDate>Tue, 01 Dec 2026 15:00:00 GMT</pubDate></item>
    </channel></rss>`;
    const parsed = await parseCalendar(rss, { now, defaultZone: "America/New_York" });
    expect(parsed).toMatchObject({ kind: "rss", title: "Meetings" });
    expect(parsed.events.map(e => [e.title, e.date.toISOString().slice(0, 10), e.time, e.location])).toEqual([
      ["Notice posted", "2026-12-01", null, null],
      ["Board meeting", "2027-02-03", "6:00 PM", "City Hall"],
    ]);
  });
});

describe("assertPublicUrl", () => {
  const resolve = (address: string) => (async () => [{ address, family: 4 }]) as never;
  it("accepts public links and webcal", async () => {
    expect((await assertPublicUrl("webcal://example.gov/cal.ics", resolve("93.184.216.34"))).toString()).toBe("https://example.gov/cal.ics");
  });
  it("blocks private and local targets", async () => {
    await expect(assertPublicUrl("http://intranet.example.gov/x", resolve("10.0.0.5"))).rejects.toThrow();
    await expect(assertPublicUrl("http://localhost/x", resolve("127.0.0.1"))).rejects.toThrow();
    await expect(assertPublicUrl("ftp://example.gov/x", resolve("93.184.216.34"))).rejects.toThrow();
  });
});
