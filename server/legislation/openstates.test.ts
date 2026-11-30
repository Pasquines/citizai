import { afterEach, describe, expect, it } from "vitest";
import { openStatesImporter, toBillRecord } from "../../scripts/legislation/openstates";
import { locationJurisdiction, billRecordSchema } from "../../shared/legislation";

const bill = {
  id: "ocd-bill/1", identifier: "HB 1", title: "Education - Funding", session: "2026RS",
  updated_at: "2026-11-20T12:00:00Z", first_action_date: "2026-01-14", latest_action_date: "2026-04-07",
  latest_action_description: "Approved by the Governor",
  sponsorships: [{ name: "Delegate A", primary: false }, { name: "Delegate B", primary: true }],
  abstracts: [{ abstract: "Altering school funding." }],
  sources: [{ url: "https://openstates.org/md/bills/2026RS/HB1/" }, { url: "http://mgaleg.maryland.gov/mgawebsite/Legislation/Details/hb0001?ys=2026RS" }],
};

afterEach(() => { delete process.env.OPENSTATES_API_KEY; });

describe("Open States importer", () => {
  it("keeps only the official source and maps fields", () => {
    const record = toBillRecord("md", bill, "2026-11-29T00:00:00.000Z")!;
    expect(billRecordSchema.parse(record)).toBeTruthy();
    expect(record.sourceUrl).toBe("https://mgaleg.maryland.gov/mgawebsite/Legislation/Details/hb0001?ys=2026RS");
    expect(record.id).toBe("md:2026RS:HB1");
    expect(record.sponsor).toBe("Delegate B");
    expect(record.lastAction).toBe("2026-04-07: Approved by the Governor");
  });

  it("skips bills without an official source page", () => {
    expect(toBillRecord("va", { ...bill, sources: [{ url: "https://openstates.org/x" }] }, "2026-11-29T00:00:00.000Z")).toBeNull();
  });

  it("requires a key and sends it as a header", async () => {
    await expect(openStatesImporter("md")()).rejects.toThrow("OPENSTATES_API_KEY");
    process.env.OPENSTATES_API_KEY = "test-key";
    const calls: Array<[URL, RequestInit]> = [];
    const fake = (async (url: URL, init: RequestInit) => {
      calls.push([url, init]);
      return new Response(JSON.stringify({ results: [bill], pagination: { max_page: 1 } }), { status: 200 });
    }) as unknown as typeof fetch;
    const records = await openStatesImporter("md", fake, async () => {})();
    expect(records).toHaveLength(1);
    expect(calls).toHaveLength(1);
    expect((calls[0][1].headers as Record<string, string>)["X-API-KEY"]).toBe("test-key");
    expect(calls[0][0].searchParams.get("jurisdiction")).toBe("md");
  });

  it("matches Maryland and Virginia locations, not West Virginia", () => {
    expect(locationJurisdiction("Baltimore, MD")).toBe("md");
    expect(locationJurisdiction("Silver Spring, Maryland")).toBe("md");
    expect(locationJurisdiction("Richmond, VA")).toBe("va");
    expect(locationJurisdiction("Arlington, Virginia")).toBe("va");
    expect(locationJurisdiction("Charleston, West Virginia")).toBeNull();
    expect(locationJurisdiction("St. Thomas, Virgin Islands")).toBe("vi");
  });
});
