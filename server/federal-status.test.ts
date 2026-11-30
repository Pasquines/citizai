import { afterEach, describe, expect, it } from "vitest";
import { latestPresidentialDocument, parseCourtDates, senateFromCongressionalRecord, sittingsFromCongressionalRecord, latestSupremeCourtAction } from "./federal-status";

const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });
afterEach(() => { delete process.env.CONGRESS_API_KEY; });

describe("federal branch status", () => {
  it("finds the newest Supreme Court date and ignores far-future ones", () => {
    expect(parseCourtDates("<td>10/06/26</td><td>11/24/26</td><td>11/10/26</td><td>12/31/99</td>")).toBe("2026-11-24");
  });
  it("uses the current term in the Supreme Court orders URL", async () => {
    const urls: string[] = [];
    const fake = (async (url: string) => { urls.push(url); return new Response("<td>11/24/26</td>"); }) as unknown as typeof fetch;
    const item = await latestSupremeCourtAction(fake, new Date("2026-11-30T12:00:00Z"));
    expect(urls[0]).toBe("https://www.supremecourt.gov/orders/ordersofthecourt/26");
    expect(item?.date).toBe("2026-11-24");
  });
  it("reads the newest presidential document from the Federal Register", async () => {
    const fake = (async () => json({ results: [{ title: "A memo", subtype: "Memorandum", signing_date: "2026-11-23", publication_date: "2026-11-27", html_url: "https://www.federalregister.gov/documents/2026/11/27/x" }] })) as unknown as typeof fetch;
    expect(await latestPresidentialDocument(fake)).toMatchObject({ detail: "Memorandum", date: "2026-11-23" });
  });
  it("finds the Senate's last sitting in the Congressional Record", async () => {
    process.env.CONGRESS_API_KEY = "k";
    const fake = (async (url: string) => url.includes("limit=5")
      ? json({ dailyCongressionalRecord: [{ issueDate: "2026-11-28T00:00:00Z", url: "https://api.congress.gov/v3/x/1" }, { issueDate: "2026-11-27T00:00:00Z", url: "https://api.congress.gov/v3/x/2" }] })
      : url.includes("/x/1") ? json({ sections: [{ name: "House Section" }] }) : json({ sections: [{ name: "Senate Section" }] })) as unknown as typeof fetch;
    expect(await senateFromCongressionalRecord(fake)).toBe("2026-11-27");
    expect(await sittingsFromCongressionalRecord(fake)).toEqual({ house: "2026-11-28", senate: "2026-11-27" });
  });
  it("skips the Senate lookup without a key", async () => {
    expect(await senateFromCongressionalRecord((async () => json({})) as unknown as typeof fetch)).toBeNull();
  });
});

import { parseArgumentDays } from "./federal-status";
describe("Supreme Court argument calendar", () => {
  it("reads argument days, including a sitting that starts the month before", () => {
    const text = "MONDAY, NOVEMBER 30 Case A TUESDAY, DECEMBER 1 Case B WEDNESDAY, DECEMBER 2 MONDAY, DECEMBER 7";
    expect(parseArgumentDays(text, 2026, 11)).toEqual(["2026-11-30", "2026-12-01", "2026-12-02", "2026-12-07"]);
    expect(parseArgumentDays("MONDAY, DECEMBER 28 TUESDAY, JANUARY 5", 2027, 0)).toEqual(["2026-12-28", "2027-01-05"]);
    const official = "For the Session Beginning November 30, 2026 Monday, November 30 (1) 25-183 CROWTHER Monday, December 7 (1) 25-840 Tuesday, December 1 (3) 25-246";
    expect(parseArgumentDays(official, 2026, 11)).toEqual(["2026-11-30", "2026-12-01", "2026-12-07"]);
  });
});
