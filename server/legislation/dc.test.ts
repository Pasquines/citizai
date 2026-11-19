import { describe, expect, it, vi } from "vitest";
vi.mock("./repository", () => ({ importState: vi.fn(), recordImport: vi.fn(), saveBills: vi.fn() }));
import { dcBill } from "./dc";

describe("DC LIMS official records", () => {
  it("maps documented search fields without inventing a numeric identifier or summary", () => {
    const bill = dcBill({
      legislationNumber: "PR26-0835", title: "Madrone – DC Student Housing I, LLC, Revenue Bonds Project Emergency Approval Resolution of 2026",
      introducers: "Chairman Mendelson", status: "Approved", introductionDate: "2026-11-04T00:00:00", shortDescription: null,
    }, "2026-11-19T04:00:00.000Z");
    expect(bill.sourceUrl).toBe("https://lims.dccouncil.gov/Legislation/PR26-0835");
    expect(bill.sponsor).toBe("Chairman Mendelson");
    expect(bill.status).toBe("Approved");
    expect(bill.summary).toBe("");
    expect(bill.sourceUpdatedAt).toBe(null);
  });
  it("rejects incomplete records instead of fabricating bill numbers", () => {
    expect(() => dcBill({ title: "Incomplete" })).toThrow();
  });
});
