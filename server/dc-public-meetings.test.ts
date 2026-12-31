import { afterEach, describe, expect, it } from "vitest";
import { dcMeetingEvents, dcMeetingsRead, loadDcMeetings, loadStoredDcMeetings, OPEN_DC_MEETINGS, parseOpenDcMeetings, refreshDcMeetings, setDcMeetingsForTest, useDcMeetingStore } from "./dc-public-meetings";
import { calendarEvents, icsDocument } from "./calendar-output";
import { upcomingFor } from "./civic-dates";
import { visibleCivicEvents } from "./civic-starter-events";
import { parseIcs } from "./calendar-import";

// Rows copied from https://www.open-dc.gov/public-bodies/meetings on Dec. 28, 2026: a start and end
// time, a start time only, a meeting with no public body linked, and one with no location.
const PAGE = `<div class="view-content">
  <div class="views-row views-row-1 views-row-odd views-row-first">
  <div class="views-field views-field-title">        <h3 class="field-content"><a href="/meeting/dc-state-board-education-monthly-working-session-47">DC State Board of Education Monthly Working Session</a></h3>  </div>
  <div class="views-field views-field-field-public-body field-separator">    <strong class="views-label views-label-field-public-body">Public Body: </strong>    <span class="field-content"><a href="/public-bodies/dc-state-board-education">DC State Board of Education</a></span>  </div>
  <div class="views-field views-field-field-dates">    <strong class="views-label views-label-field-dates">Dates: </strong>    <span class="field-content"><span class="date-display-single">Jan 6, 2027 <span class="date-display-range"><span class="date-display-start" property="dc:date" datatype="xsd:dateTime" content="2027-01-06T17:00:00-05:00">5:00 pm</span> to <span class="date-display-end" property="dc:date" datatype="xsd:dateTime" content="2027-01-06T20:00:00-05:00">8:00 pm</span></span></span></span>  </div>
  <div class="views-field views-field-field-event-place">    <strong class="views-label views-label-field-event-place">Location: </strong>    <span class="field-content">Livestream (See description)</span>  </div>  </div>
  <div class="views-row views-row-3 views-row-odd">
  <div class="views-field views-field-title">        <h3 class="field-content"><a href="/meeting/board-funeral-directors-monthly-meeting-21">Board Of Funeral Directors Monthly Meeting</a></h3>  </div>
  <div class="views-field views-field-field-public-body field-separator">    <strong class="views-label views-label-field-public-body">Public Body: </strong>    <span class="field-content"><a href="/public-bodies/board-funeral-directors">Board of Funeral Directors</a></span>  </div>
  <div class="views-field views-field-field-dates">    <strong class="views-label views-label-field-dates">Dates: </strong>    <span class="field-content"><span class="date-display-single" property="dc:date" datatype="xsd:dateTime" content="2027-01-07T13:00:00-05:00">Jan 7, 2027 1:00 pm</span></span>  </div>
  <div class="views-field views-field-field-event-place">    <strong class="views-label views-label-field-event-place">Location: </strong>    <span class="field-content">Virtual; Zoom</span>  </div>  </div>
  <div class="views-row views-row-6 views-row-even">
  <div class="views-field views-field-title">        <h3 class="field-content"><a href="/meeting/oea-board-meeting-43">OEA Board Meeting</a></h3>  </div>
  <div class="views-field views-field-field-public-body field-separator">    <strong class="views-label views-label-field-public-body">Public Body: </strong>    <span class="field-content"><a href="/public-bodies/office-employee-appeals-oea">Office of Employee Appeals (OEA)</a></span>  </div>
  <div class="views-field views-field-field-dates">    <strong class="views-label views-label-field-dates">Dates: </strong>    <span class="field-content"><span class="date-display-single">Jan 14, 2027 <span class="date-display-range"><span class="date-display-start" property="dc:date" datatype="xsd:dateTime" content="2027-01-14T09:30:00-05:00">9:30 am</span> to <span class="date-display-end" property="dc:date" datatype="xsd:dateTime" content="2027-01-14T11:30:00-05:00">11:30 am</span></span></span></span>  </div>
  <div class="views-field views-field-field-event-place">    <strong class="views-label views-label-field-event-place">Location: </strong>    <span class="field-content"></span>  </div>  </div>
  <div class="views-row views-row-8 views-row-even">
  <div class="views-field views-field-title">        <h3 class="field-content"><a href="/meeting/dc-pcsb-jan-19-2027-special-board-meeting-dc-wildflower-pcs-5-yr-charter-review">DC PCSB - Jan 19, 2027 Special Board Meeting: DC Wildflower PCS 5 Yr. Charter Review</a></h3>  </div>
  <div class="views-field views-field-field-public-body field-separator">    <strong class="views-label views-label-field-public-body">Public Body: </strong>    <span class="field-content"></span>  </div>
  <div class="views-field views-field-field-dates">    <strong class="views-label views-label-field-dates">Dates: </strong>    <span class="field-content"><span class="date-display-single" property="dc:date" datatype="xsd:dateTime" content="2027-01-19T17:30:00-05:00">Jan 19, 2027 5:30 pm</span></span>  </div>
  <div class="views-field views-field-field-event-place">    <strong class="views-label views-label-field-event-place">Location: </strong>    <span class="field-content">DC PCSB</span>  </div>  </div>
</div>`;

afterEach(() => { setDcMeetingsForTest(null); useDcMeetingStore(null); });

describe("DC public body meetings (open-dc.gov)", () => {
  it("reads each meeting as posted, with its own page", () => {
    const meetings = parseOpenDcMeetings(PAGE);
    expect(meetings).toHaveLength(4);
    expect(meetings[0]).toEqual({
      path: "/meeting/dc-state-board-education-monthly-working-session-47",
      title: "DC State Board of Education Monthly Working Session",
      publicBody: "DC State Board of Education",
      start: "2027-01-06T17:00:00-05:00",
      end: "2027-01-06T20:00:00-05:00",
      location: "Livestream (See description)",
      url: "https://www.open-dc.gov/meeting/dc-state-board-education-monthly-working-session-47",
    });
    expect(meetings[1]).toMatchObject({ title: "Board Of Funeral Directors Monthly Meeting", start: "2027-01-07T13:00:00-05:00", end: null, location: "Virtual; Zoom" });
    expect(meetings[2]).toMatchObject({ publicBody: "Office of Employee Appeals (OEA)", location: null });
    expect(meetings[3]).toMatchObject({ publicBody: null, location: "DC PCSB" });
  });

  it("skips rows without a link or a machine-readable start", () => {
    expect(parseOpenDcMeetings('<div class="views-row x"><h3 class="field-content">No link</h3></div>')).toEqual([]);
    expect(parseOpenDcMeetings('<div class="views-row x"><h3 class="field-content"><a href="https://example.com/meeting/x">Elsewhere</a></h3><span class="date-display-single" content="2027-01-07T13:00:00-05:00">x</span></div>')).toEqual([]);
    expect(parseOpenDcMeetings('<div class="views-row x"><h3 class="field-content"><a href="/meeting/x">Bad date</a></h3><span class="date-display-single" content="soon">x</span></div>')).toEqual([]);
  });

  it("becomes DC calendar events dated by their day in DC, with posted times, and drops past ones", () => {
    setDcMeetingsForTest(parseOpenDcMeetings(PAGE));
    const events = dcMeetingEvents(new Date("2027-01-10T15:00:00Z"));
    expect(events.map(e => e.title)).toEqual(["OEA Board Meeting", "DC PCSB - Jan 19, 2027 Special Board Meeting: DC Wildflower PCS 5 Yr. Charter Review"]);
    expect(events[0]).toMatchObject({
      date: new Date("2027-01-14T00:00:00Z"), time: "9:30 AM – 11:30 AM", type: "Government Meeting", jurisdiction: "dc",
      url: "https://www.open-dc.gov/meeting/oea-board-meeting-43", location: null,
      description: "Public body: Office of Employee Appeals (OEA). From the DC Office of Open Government's meeting calendar.",
    });
    expect(events[1].time).toBe("5:30 PM");
    expect(events[0].id).not.toBe(events[1].id);
    // A 7:30 p.m. meeting in DC is still that day, though it is the next day in UTC.
    setDcMeetingsForTest([{ path: "/meeting/x", title: "Evening", publicBody: null, start: "2027-01-12T19:30:00-05:00", end: null, location: null, url: "https://www.open-dc.gov/meeting/x" }]);
    expect(dcMeetingEvents(new Date("2027-01-12T12:00:00Z"))[0].date).toEqual(new Date("2027-01-12T00:00:00Z"));
  });

  it("reads pages one at a time with the 10-second crawl delay, stopping at an empty page", async () => {
    const asked: string[] = [];
    const waits: number[] = [];
    const fetchImpl = (async (url: string) => {
      asked.push(url);
      return new Response(url.endsWith("page=2") ? '<div class="view-content"></div>' : PAGE, { status: 200 });
    }) as unknown as typeof fetch;
    const meetings = await loadDcMeetings(fetchImpl, async ms => { waits.push(ms); });
    expect(asked).toEqual([OPEN_DC_MEETINGS, `${OPEN_DC_MEETINGS}?page=1`, `${OPEN_DC_MEETINGS}?page=2`]);
    expect(waits).toEqual([10_000, 10_000]);
    expect(meetings).toHaveLength(4); // the same meetings on two pages count once
  });

  it("fails when the first page can't be read, so the last good list is kept", async () => {
    const fetchImpl = (async () => new Response("", { status: 503 })) as unknown as typeof fetch;
    await expect(loadDcMeetings(fetchImpl, async () => {})).rejects.toThrow(/503/);
  });

  it("gives each page 90 seconds, since the site can be very slow", async () => {
    let signal: AbortSignal | undefined;
    const fetchImpl = (async (_url: string, init?: RequestInit) => { signal = init?.signal ?? undefined; return new Response(PAGE); }) as unknown as typeof fetch;
    await loadDcMeetings(fetchImpl, async () => {}, 1);
    expect(signal).toBeDefined();
    const fast = (async (_url: string, init?: RequestInit) => new Promise((_, reject) => init?.signal?.addEventListener("abort", () => reject(new Error("timed out"))))) as unknown as typeof fetch;
    await expect(loadDcMeetings(fast, async () => {}, 1, 20)).rejects.toThrow(/timed out/);
  });

  it("saves each good read and uses a recent saved one after a restart or a failed read", async () => {
    const saved: Array<{ fetchedAt: number; meetings: unknown[] }> = [];
    useDcMeetingStore({ read: async () => saved.at(-1) as any ?? null, write: async s => { saved.push(s); } });
    const good = (async () => new Response(PAGE)) as unknown as typeof fetch;
    expect(await refreshDcMeetings(good, async () => {})).toBe(true);
    expect(saved).toHaveLength(1);
    setDcMeetingsForTest(null);
    expect(dcMeetingsRead()).toBe(false);
    const down = (async () => new Response("<h1>504 Gateway Time-out</h1>", { status: 504 })) as unknown as typeof fetch;
    expect(await refreshDcMeetings(down, async () => {})).toBe(false);
    expect(await loadStoredDcMeetings()).toBe(true);
    expect(dcMeetingsRead()).toBe(true);
    expect(dcMeetingEvents(new Date("2027-01-01T15:00:00Z"))).toHaveLength(4);
  });

  it("doesn't use a saved read more than a week old", async () => {
    useDcMeetingStore({ read: async () => ({ fetchedAt: Date.now() - 8 * 86_400_000, meetings: parseOpenDcMeetings(PAGE) }), write: async () => {} });
    expect(await loadStoredDcMeetings()).toBe(false);
    expect(dcMeetingsRead()).toBe(false);
  });

  it("show on DC's calendar, its public feed and the meetings tool, and nowhere else", () => {
    const now = new Date("2027-01-01T15:00:00Z");
    setDcMeetingsForTest(parseOpenDcMeetings(PAGE));
    const dc = calendarEvents("dc", now);
    expect(dc.filter(e => e.id.startsWith("opendc-"))).toHaveLength(4);
    expect(calendarEvents("pr", now).some(e => e.id.startsWith("opendc-"))).toBe(false);
    expect(calendarEvents("us", now).some(e => e.id.startsWith("opendc-"))).toBe(false);
    const ics = icsDocument({ slug: "dc", name: "Washington, DC" }, dc, now);
    expect(parseIcs(ics, { now }).events.some(e => e.title === "OEA Board Meeting")).toBe(true);
    expect(upcomingFor("Washington, DC", ["Government Meeting"], now).events.some(e => e.title === "Board Of Funeral Directors Monthly Meeting")).toBe(true);
    expect(upcomingFor("Ponce, Puerto Rico", ["Government Meeting"], now).events.some(e => e.title === "Board Of Funeral Directors Monthly Meeting")).toBe(false);
    const visible = visibleCivicEvents([], now).find(e => e.title === "DC State Board of Education Monthly Working Session");
    expect(visible).toMatchObject({ jurisdiction: "dc", location: "Livestream (See description)", createdBy: null, time: "5:00 PM – 8:00 PM" });
  });

  it("adds nothing before the first read", () => {
    expect(dcMeetingEvents(new Date("2027-01-01T15:00:00Z"))).toEqual([]);
  });
});
