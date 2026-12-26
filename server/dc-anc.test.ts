// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  ANC_LOCATOR, MAR_GEOCODER, OANC_CALENDAR, SMD_LAYER,
  calendarUrl, cleanStreetAddress, clearAncCache, displayName, myAnc, oancName, parseOancCalendar, pickCandidate, smdFromGis, todayInDC, upcomingFor,
} from "./dc-anc";

// Shapes captured from the live sources on Dec. 9, 2026.
const mar = (addr: string, type = "PointAddress", score = 100, x = -77.031355163564, y = 38.895010123449) =>
  ({ address: addr, location: { x, y }, score, attributes: { Match_addr: addr, Addr_type: type } });
const gis = (attributes: Record<string, unknown>) => ({ displayFieldName: "NAME", features: [{ attributes }] });
const row2C03 = { SMD_ID: "2C03", ANC_ID: "2C", REP_NAME: "THOMAS S. LEE", EMAIL: "2C03@anc.dc.gov", WEB_URL: "https://www.anc2c.us/", EDITED: 1741734171000 };
const events = [
  { title: "October 20, 2026, ANC 2C Public Meeting", url: "/event/october-20-2026-anc-2c-public-meeting", start: "2026-10-20T18:00:00" },
  { title: "January 12, 2027, ANC 2C Hybrid Meeting", url: "/event/january-12-2027-anc-2c-hybrid-meeting", start: "2027-01-12T18:00:00" },
  { title: "December 8, 2026, ANC 2C Hybrid Meeting", url: "/event/december-8-2026-anc-2c-hybrid-meeting", start: "2026-12-08T18:00:00" },
  { title: "December 9, 2026, ANC 2C1 Test", url: "/event/x", start: "2026-12-09T18:00:00" },
  { title: "November 11, 2026, ANC 4C Hybrid Meeting (Canceled)", url: "/event/november-11-2026-anc-4c-hybrid-meeting-canceled", start: "2026-11-11T18:30:00" },
  { title: "December 15, 2026, ANC 6/8F Hybrid Meeting", url: "/event/december-15-2026-anc-68f-hybrid-meeting", start: "2026-12-15T19:00:00" },
  { title: "Tom &amp; Jerry&#039;s ANC 2C Special Meeting", url: "/event/special", start: "2026-12-20T19:00:00" },
];
const calendarHtml = (list = events) => `<html><head>
    <script type="application/json" data-drupal-selector="drupal-settings-json">${JSON.stringify({
      path: {}, fullCalendarView: [{ calendar_options: JSON.stringify({ timeZone: "America/New_York", events: list }) }],
    })}</script></head><body></body></html>`;

function fakeFetch(routes: Record<string, unknown>) {
  return vi.fn(async (url: string) => {
    const key = Object.keys(routes).sort((a, b) => b.length - a.length).find(prefix => String(url).startsWith(prefix));
    if (!key) return new Response("not found", { status: 404 });
    const body = routes[key];
    if (body instanceof Response) return body;
    return new Response(typeof body === "string" ? body : JSON.stringify(body));
  });
}

const now = new Date("2026-12-09T15:00:00Z");
const dcReader = { location: "Washington, DC", streetAddress: "1350 Pennsylvania Ave NW, Washington, DC 20004" };

beforeEach(() => clearAncCache());

describe("cleanStreetAddress", () => {
  it("drops a trailing city, state and ZIP, which the MAR geocoder misreads", () => {
    expect(cleanStreetAddress("1350 Pennsylvania Ave NW, Washington, DC 20004")).toBe("1350 Pennsylvania Ave NW");
    expect(cleanStreetAddress("1350 pennsylvania ave nw washington dc")).toBe("1350 pennsylvania ave nw");
    expect(cleanStreetAddress("1350 Pennsylvania Ave NW, Apt 4, Washington, D.C. 20004-1234, USA")).toBe("1350 Pennsylvania Ave NW, Apt 4");
    expect(cleanStreetAddress("1100 4th St SW")).toBe("1100 4th St SW");
  });
});

describe("pickCandidate", () => {
  it("takes the best address match", () => {
    expect(pickCandidate({ candidates: [mar("1350 PENNSYLVANIA AVENUE NW")] })).toEqual({ x: -77.031355163564, y: 38.895010123449, matched: "1350 PENNSYLVANIA AVENUE NW" });
  });
  it("calls a tie between two addresses ambiguous (no quadrant given)", () => {
    expect(pickCandidate({ candidates: [mar("1100 4TH STREET SW", "PointAddress", 99.06), mar("1100 4TH STREET NE", "PointAddress", 99.06)] })).toBe("ambiguous");
  });
  it("ignores intersections, places and weak matches", () => {
    expect(pickCandidate({ candidates: [mar("PENNSYLVANIA AVE NW AND WASHINGTON CIR NW", "POI", 79.66)] })).toBe("not-found");
    expect(pickCandidate({ candidates: [mar("1350 PENNSYLVANIA AVENUE NW", "PointAddress", 88.46)] })).toBe("not-found");
    expect(pickCandidate({ candidates: [] })).toBe("not-found");
  });
});

describe("displayName", () => {
  it("turns published capitals into a readable name", () => {
    expect(displayName("THOMAS S. LEE")).toBe("Thomas S. Lee");
    expect(displayName("DERRICK O. HOLLOWAY, SR.")).toBe("Derrick O. Holloway, Sr.");
    expect(displayName("TH-JUAN MCLEESE-LEWIS")).toBe("Th-Juan McLeese-Lewis");
    expect(displayName('ELIZABETH "LIZ" NAGY')).toBe('Elizabeth "Liz" Nagy');
    expect(displayName("CHARQUINTA (CHAR) MCCRAY")).toBe("Charquinta (Char) McCray");
  });
  it("leaves mixed-case words as published", () => {
    expect(displayName("Malcolm Williams")).toBe("Malcolm Williams");
    expect(displayName("CLAIRE MCcAFFERTY")).toBe("Claire MCcAFFERTY");
  });
});

describe("smdFromGis", () => {
  it("reads the SMD, ANC and commissioner", () => {
    expect(smdFromGis(gis(row2C03))).toEqual({
      smd: "2C03", anc: "2C", commissioner: "Thomas S. Lee", vacant: false, email: "2C03@anc.dc.gov", website: "https://www.anc2c.us/", updated: "2025-03-11T23:02:51.000Z",
    });
  });
  it("marks a vacant seat", () => {
    const smd = smdFromGis(gis({ SMD_ID: "7E07", ANC_ID: "7E", REP_NAME: "VACANT", EMAIL: "7E07@anc.dc.gov", WEB_URL: "https://anc7e.us/", EDITED: null }));
    expect(smd).toMatchObject({ commissioner: null, vacant: true, updated: null });
  });
  it("drops malformed emails and non-links as published", () => {
    const smd = smdFromGis(gis({ SMD_ID: "2E04", ANC_ID: "2E", REP_NAME: "A NAME", EMAIL: "2E04@anc,dc.gov", WEB_URL: "na" }));
    expect(smd).toMatchObject({ email: null, website: null });
  });
  it("returns null when the point is outside every SMD", () => {
    expect(smdFromGis({ features: [] })).toBeNull();
  });
});

describe("OANC calendar", () => {
  it("parses the events from the page's settings JSON", () => {
    const parsed = parseOancCalendar(calendarHtml());
    expect(parsed).toHaveLength(events.length);
    expect(parsed[0]).toEqual({ title: "October 20, 2026, ANC 2C Public Meeting", start: "2026-10-20T18:00:00", url: "https://oanc.dc.gov/event/october-20-2026-anc-2c-public-meeting" });
    expect(parsed[6].title).toBe("Tom & Jerry's ANC 2C Special Meeting");
  });
  it("throws when the page isn't the calendar (e.g. a Cloudflare challenge)", () => {
    expect(() => parseOancCalendar("<html>Just a moment...</html>")).toThrow();
  });
  it("lists the ANC's meetings from today on, soonest first", () => {
    const upcoming = upcomingFor(parseOancCalendar(calendarHtml()), "2C", "2026-12-08");
    expect(upcoming.map(e => e.start)).toEqual(["2026-12-08T18:00:00", "2026-12-20T19:00:00", "2027-01-12T18:00:00"]);
  });
  it("matches OANC's 6/8F for DC GIS's 8F", () => {
    expect(oancName("8F")).toBe("6/8F");
    expect(upcomingFor(parseOancCalendar(calendarHtml()), "8F", "2026-12-09").map(e => e.title)).toEqual(["December 15, 2026, ANC 6/8F Hybrid Meeting"]);
    expect(calendarUrl("8F")).toBe(`${OANC_CALENDAR}?field_anc_tag_target_id=53`);
    expect(calendarUrl("3/4G")).toBe(`${OANC_CALENDAR}?field_anc_tag_target_id=36`);
  });
  it("uses DC's date, not UTC's", () => {
    expect(todayInDC(new Date("2026-12-10T03:00:00Z"))).toBe("2026-12-09");
  });
});

describe("myAnc", () => {
  const routes = {
    [`${MAR_GEOCODER}/findAddressCandidates`]: { candidates: [mar("1350 PENNSYLVANIA AVENUE NW")] },
    [`${SMD_LAYER}/query`]: gis(row2C03),
    [OANC_CALENDAR]: calendarHtml(),
  };

  it("skips readers outside DC", async () => {
    const fetchImpl = fakeFetch(routes);
    expect(await myAnc({ location: "San Juan, PR", streetAddress: "1 Calle Luna" }, fetchImpl as any, now)).toEqual({ status: "not-dc" });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("asks for a street address when there isn't one", async () => {
    expect(await myAnc({ location: "Washington, DC" }, fakeFetch(routes) as any, now)).toEqual({ status: "needs-address", locatorUrl: ANC_LOCATOR });
  });

  it("finds the ANC, commissioner and next meetings from a street address", async () => {
    const fetchImpl = fakeFetch(routes);
    const result = await myAnc(dcReader, fetchImpl as any, now);
    expect(result).toMatchObject({
      status: "found", smd: "2C03", anc: "2C", commissioner: "Thomas S. Lee", email: "2C03@anc.dc.gov", matchedAddress: "1350 PENNSYLVANIA AVENUE NW",
      calendarUrl: `${OANC_CALENDAR}?field_anc_tag_target_id=25`,
    });
    expect(result.status === "found" && result.meetings?.map(m => m.start)).toEqual(["2026-12-20T19:00:00", "2027-01-12T18:00:00"]);
    const geocodeUrl = String(fetchImpl.mock.calls[0][0]);
    expect(geocodeUrl).toContain(`SingleLine=${encodeURIComponent("1350 Pennsylvania Ave NW")}&`);
    expect(String(fetchImpl.mock.calls[1][0])).toContain("geometry=-77.031355163564,38.895010123449");
  });

  it("still answers, with no meetings, when OANC's calendar can't be read", async () => {
    const result = await myAnc(dcReader, fakeFetch({ ...routes, [OANC_CALENDAR]: new Response("blocked", { status: 403 }) }) as any, now);
    expect(result).toMatchObject({ status: "found", smd: "2C03", meetings: null });
  });

  it("reports an ambiguous address", async () => {
    const result = await myAnc({ location: "Washington, DC", streetAddress: "1100 4th St" }, fakeFetch({
      ...routes, [`${MAR_GEOCODER}/findAddressCandidates`]: { candidates: [mar("1100 4TH STREET SW", "PointAddress", 99.06), mar("1100 4TH STREET NE", "PointAddress", 99.06)] },
    }) as any, now);
    expect(result).toEqual({ status: "ambiguous", locatorUrl: ANC_LOCATOR });
  });

  it("reports an address DC's database doesn't have", async () => {
    const result = await myAnc({ location: "Washington, DC", streetAddress: "123 Fake Street" }, fakeFetch({
      ...routes, [`${MAR_GEOCODER}/findAddressCandidates`]: { candidates: [] },
    }) as any, now);
    expect(result).toEqual({ status: "not-found", locatorUrl: ANC_LOCATOR });
  });
});
