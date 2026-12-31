import { describe, expect, it } from "vitest";
import {
  daysBetween, deadlineReminders, formatMeetingTime, icsEvent, icsFileName, meetingQuestion, meetingReminders, relativeDay, shiftYmd, ymdIn, zonedInstant,
  type FeedMeeting,
} from "./feed-cards";

const DC = "America/New_York";
const meeting: FeedMeeting = {
  id: "opendc-abc", title: "Monthly Working Session", publicBody: "DC State Board of Education",
  startsAt: "2027-01-06T17:00:00-05:00", endsAt: "2027-01-06T20:00:00-05:00", location: "Livestream",
  url: "https://www.open-dc.gov/event/monthly-working-session", page: "/dc/meetings/opendc-abc",
};

describe("feed card times", () => {
  it("turns a wall-clock time in a place into an instant, across daylight saving", () => {
    expect(zonedInstant("2027-01-06", 7, 0, DC).toISOString()).toBe("2027-01-06T12:00:00.000Z");
    expect(zonedInstant("2027-07-06", 7, 0, DC).toISOString()).toBe("2027-07-06T11:00:00.000Z");
    expect(zonedInstant("2027-03-14", 9, 0, DC).toISOString()).toBe("2027-03-14T13:00:00.000Z"); // the day clocks spring forward
    expect(zonedInstant("2027-01-06", 7, 0, "Pacific/Guam").toISOString()).toBe("2027-01-05T21:00:00.000Z");
  });
  it("reads days in the place, not in UTC", () => {
    expect(ymdIn(new Date("2027-01-07T03:00:00Z"), DC)).toBe("2027-01-06");
    expect(daysBetween("2026-12-30", "2027-01-06")).toBe(7);
    expect(shiftYmd("2027-03-01", -1)).toBe("2027-02-28");
    expect(relativeDay("2027-01-06", "2026-12-30", "en")).toBe("In 7 days");
    expect(relativeDay("2026-12-31", "2026-12-30", "es")).toBe("Mañana");
    expect(relativeDay("2026-12-30", "2026-12-30", "en")).toBe("Today");
  });
  it("shows a meeting's posted time range in its own time zone", () => {
    expect(formatMeetingTime(meeting, DC, "en")).toMatch(/^5:00\s?–\s?8:00\sPM EST$/);
    expect(formatMeetingTime({ startsAt: meeting.startsAt, endsAt: null }, DC, "en")).toBe("5:00 PM EST");
  });
});

describe("reminders", () => {
  it("offers the day before and that morning at 7, and an hour before, only while ahead", () => {
    const early = meetingReminders(meeting.startsAt, DC, new Date("2026-12-30T12:00:00Z"));
    expect(early.map(o => [o.id, o.at.toISOString()])).toEqual([
      ["day-before", "2027-01-05T12:00:00.000Z"],
      ["morning-of", "2027-01-06T12:00:00.000Z"],
      ["hour-before", "2027-01-06T21:00:00.000Z"],
    ]);
    expect(meetingReminders(meeting.startsAt, DC, new Date("2027-01-06T15:00:00Z")).map(o => o.id)).toEqual(["hour-before"]);
    expect(meetingReminders(meeting.startsAt, DC, new Date("2027-01-06T22:30:00Z"))).toEqual([]);
  });
  it("skips 'that morning' for meetings that start early", () => {
    expect(meetingReminders("2027-01-06T08:00:00-05:00", DC, new Date("2026-12-30T12:00:00Z")).map(o => o.id)).toEqual(["day-before", "hour-before"]);
  });
  it("offers deadline reminders at 9 a.m. in the deadline's time zone", () => {
    const options = deadlineReminders("2027-01-27", DC, new Date("2026-12-30T12:00:00Z"));
    expect(options.map(o => [o.id, o.at.toISOString()])).toEqual([
      ["week-before", "2027-01-20T14:00:00.000Z"],
      ["day-before", "2027-01-26T14:00:00.000Z"],
      ["last-day", "2027-01-27T14:00:00.000Z"],
    ]);
    expect(deadlineReminders("2027-01-02", DC, new Date("2026-12-30T12:00:00Z")).map(o => o.id)).toEqual(["day-before", "last-day"]);
    expect(deadlineReminders("not a date", DC)).toEqual([]);
  });
});

describe("calendar files", () => {
  it("write a timed event with an alarm at the chosen time", () => {
    const ics = icsEvent({ uid: meeting.id, title: "Board; Working, Session", location: "Room 1, 441 4th St NW", url: meeting.url, start: { at: meeting.startsAt, end: meeting.endsAt } },
      new Date("2027-01-06T12:00:00Z"), new Date("2026-12-30T00:00:00Z"));
    expect(ics).toContain("DTSTART:20270106T220000Z\r\nDTEND:20270107T010000Z");
    expect(ics).toContain("SUMMARY:Board\\; Working\\, Session");
    expect(ics).toContain("BEGIN:VALARM\r\nACTION:DISPLAY");
    expect(ics).toContain("TRIGGER;VALUE=DATE-TIME:20270106T120000Z");
    expect(ics).toContain("UID:opendc-abc@citiz.ai");
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
  });
  it("write an all-day deadline without an alarm when none is chosen", () => {
    const ics = icsEvent({ uid: "fr-1", title: "Public comment closes", start: { day: "2027-01-27" } });
    expect(ics).toContain("DTSTART;VALUE=DATE:20270127\r\nDTEND;VALUE=DATE:20270128");
    expect(ics).not.toContain("VALARM");
  });
  it("fold long lines at 75 octets without splitting characters", () => {
    const ics = icsEvent({ uid: "x", title: "Reunión ".repeat(20), start: { day: "2027-01-27" } });
    for (const line of ics.split("\r\n")) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    expect(ics.split("\r\n").filter(l => l.startsWith(" ")).length).toBeGreaterThan(0);
    expect(icsFileName("DC State Board: Monthly Working Session!")).toBe("dc-state-board-monthly-working-session.ics");
  });
});

describe("what the reader's AI gets", () => {
  it("is the meeting as posted, with its link, and nothing about the reader", () => {
    const text = meetingQuestion(meeting, "Wednesday, January 6, 5:00 – 8:00 PM EST", "en");
    expect(text).toContain('DC State Board of Education posted this public meeting: "Monthly Working Session"');
    expect(text).toContain("Where: Livestream");
    expect(text).toContain(`Meeting page: ${meeting.url}`);
    expect(meetingQuestion({ ...meeting, publicBody: null, location: null }, "x", "es")).toMatch(/^Reunión pública: "Monthly Working Session"\nCuándo: x\nPágina de la reunión/);
  });
});
