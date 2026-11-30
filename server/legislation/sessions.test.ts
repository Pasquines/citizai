import { describe, expect, it } from "vitest";
import { easternTimestamp, parseHouse, parseSenate, unknownSession, senateLastSitting } from "../../scripts/legislation/sessions";
import { publicSession } from "../../shared/legislation";

describe("official session evidence", () => {
  const xml = (time: string, action: string) => `<house-floor-activities lastBuildDate="2026-11-18T23:00:00">
    <floor_action><action_time for-search="${time}"/><action_description>${action}</action_description></floor_action></house-floor-activities>`;
  it("converts Eastern timestamps using the date's actual daylight offset", () => {
    expect(easternTimestamp("20261118T10:00:00")).toBe("2026-11-18T15:00:00.000Z");
    expect(easternTimestamp("20260718T10:00:00")).toBe("2026-07-18T14:00:00.000Z");
  });
  it("does not treat a newly downloaded stale feed as a current session", () => {
    const record = parseHouse(xml("20260103T12:03:12", "The House convened."), "https://clerk.house.gov/floor/20261118.xml", new Date("2026-11-18T20:00:00Z"));
    expect(record.status).toBe("Unknown");
    expect(publicSession("us_house", record, new Date("2026-11-18T20:00:00Z")).status).toBe("Unknown");
  });
  it("distinguishes fresh adjournment from a fresh convening", () => {
    const now = new Date("2026-11-18T15:10:00Z");
    expect(parseHouse(xml("20261118T10:00:00", "The House adjourned."), "https://clerk.house.gov/floor/20261118.xml", now).status).toBe("Adjourned");
    expect(parseHouse(xml("20261118T10:00:00", "The House convened."), "https://clerk.house.gov/floor/20261118.xml", now).status).toBe("In Session");
  });
  it("never infers that the Senate is sitting from a scheduled convening", () => {
    expect(parseSenate("<table><tr><td>Thursday, Nov 19, 2026 Convene at 10:00 a.m.</td></tr></table>").status).toBe("Unknown");
  });
  it("records the last official sitting even when live status can't be confirmed", () => {
    const now = new Date("2026-11-18T22:00:00Z");
    const record = parseHouse(xml("20261118T10:00:00", "The House convened."), "https://clerk.house.gov/floor/20261118.xml", now);
    expect(record.status).toBe("Unknown");
    expect(record.lastSitting).toBe("2026-11-18T15:00:00.000Z");
    expect(publicSession("us_house", record, now).lastSitting).toBe("2026-11-18T15:00:00.000Z");
    const senate = parseSenate("<table><tr><td>Tuesday, Nov 17, 2026 The Senate convened at 10:00 a.m. and adjourned at 6:30 p.m.</td></tr></table>", now);
    expect(senate.lastSitting).toBe("2026-11-17T23:30:00.000Z");
  });
  it("finds the Senate's last sitting, including pro forma sessions, and ignores future schedules", () => {
    const page = "Friday, November 27, 2026 The Senate convened at 12:00 p.m. for a pro forma session. Monday, November 30, 2026 The Senate will convene at 3:00 p.m.";
    expect(senateLastSitting(page, new Date("2026-11-29T12:00:00Z"))).toBe("2026-11-27T17:00:00.000Z");
    expect(parseSenate(`<div>${page}</div>`, new Date("2026-11-29T12:00:00Z")).lastSitting).toBe("2026-11-27T17:00:00.000Z");
  });
  it("does not claim to have fetched an unavailable PR sitting source", () => {
    expect(unknownSession("pr_house").fetchedAt).toBe(null);
    expect(unknownSession("pr_senate").evidenceAt).toBe(null);
  });
});
