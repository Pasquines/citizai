import { describe, expect, it } from "vitest";
import { officialUrl, locationJurisdiction, publicSession, type SessionRecord } from "./legislation";

describe("official legislative provenance", () => {
  it("rejects deceptive sources and insecure URLs", () => {
    expect(officialUrl("https://www.congress.gov/bill/119th-congress/house-bill/1")).toBe(true);
    for (const url of ["https://congress.gov.attacker.test/x", "javascript:alert(1)", "http://congress.gov", "https://fake:password@congress.gov"]) {
      expect(officialUrl(url)).toBe(false);
    }
  });
  it("does not invent coverage for unsupported places", () => {
    expect(locationJurisdiction("Austin, Texas")).toBe(null);
    expect(locationJurisdiction("San Juan, Puerto Rico")).toBe("pr");
    expect(locationJurisdiction("Washington, DC")).toBe("dc");
    expect(locationJurisdiction("Pago Pago, American Samoa")).toBe("as");
    expect(locationJurisdiction("Saipan, CNMI")).toBe("mp");
  });
  it("uses unknown for missing or expired session evidence, never a recess calendar", () => {
    const record: SessionRecord = { id: "us_house", status: "In Session",
      sourceUrl: "https://clerk.house.gov/FloorSummary", fetchedAt: "2026-11-18T15:00:00Z",
      evidenceAt: "2026-11-18T15:00:00Z", validUntil: "2026-11-18T15:30:00Z", evidence: "The House convened." };
    expect(publicSession("us_house").status).toBe("Unknown");
    expect(publicSession("us_house", record, new Date("2026-11-18T15:10:00Z")).status).toBe("In Session");
    expect(publicSession("us_house", record, new Date("2026-11-18T16:00:00Z")).status).toBe("Unknown");
    expect(publicSession("pr_senate").lastUpdated).toBe(null);
  });
});

import { sittingLabel } from "./legislation";
describe("sitting labels", () => {
  const now = new Date("2026-11-18T22:00:00Z");
  it("prefers fresh live status, then the last official sitting", () => {
    expect(sittingLabel({ status: "In Session" }, "en", now)).toBe("In session");
    expect(sittingLabel({ status: "Unknown", lastSitting: "2026-11-18T15:00:00Z", tracked: true }, "en", now)).toBe("Met today");
    expect(sittingLabel({ status: "Unknown", lastSitting: "2026-11-13T15:00:00Z", tracked: true }, "en", now)).toBe("Last met Nov 13");
    expect(sittingLabel({ status: "Unknown", tracked: false }, "en", now)).toBe("Not tracked yet");
    expect(sittingLabel({ status: "Unknown", tracked: true }, "es", now)).toBe("Sin sesión reciente");
  });
});
