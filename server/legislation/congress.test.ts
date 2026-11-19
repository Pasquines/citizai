import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("./repository", () => ({ importState: vi.fn(), readBills: vi.fn(() => []), recordImport: vi.fn(), saveBills: vi.fn() }));
import { congressBill, parseCitation } from "./congress";

describe("official Congress records", () => {
  it("only maps retrieved identifiers and preserves source actions", () => {
    const bill = congressBill({ congress: 119, type: "HR", number: 123, title: "Official title",
      latestAction: { text: "Referred to the Committee on Education." }, sponsors: [{ fullName: "Official Sponsor", state: "PR" }] });
    expect(bill.sponsorRegion).toBe("PR");
    expect(bill.status).toBe("Referred to the Committee on Education.");
    expect(bill.sourceUrl).toBe("https://www.congress.gov/bill/119th-congress/house-bill/123");
    expect(bill.summary).toBe("");
  });
  it("does not infer sponsors or statuses when the API omits them", () => {
    const bill = congressBill({ congress: 119, type: "S", number: 3, title: "Official title" });
    expect(bill.sponsor).toBe(null);
    expect(bill.status).toBe("Unknown");
    expect(() => congressBill({ congress: 119, type: "not-a-bill", number: "made-up" })).toThrow();
  });
  it("normalizes user citations without generating bill identifiers", () => {
    expect(parseCitation("H.R. 123")).toEqual({ type: "hr", number: "123" });
    expect(parseCitation("S.J.Res. 8")).toEqual({ type: "sjres", number: "8" });
    expect(parseCitation("healthcare")).toBe(null);
  });
});
