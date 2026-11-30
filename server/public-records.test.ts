import { describe, expect, it } from "vitest";
import { searchCourtCases, searchFederalRegister } from "./public-records";

const json = (body: unknown, status = 200) => (async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;

describe("searchFederalRegister", () => {
  it("maps documents with agency and comment deadline", async () => {
    const result = await searchFederalRegister("voting", { fetchImpl: json({ results: [{
      document_number: "2026-07930", title: "Election survey", type: "Notice", abstract: "<p>Seeks comment</p>",
      publication_date: "2026-04-23", html_url: "https://www.federalregister.gov/documents/2026/04/23/2026-07930/x",
      comments_close_on: "2026-05-25", agencies: [{ name: "Election Assistance Commission" }],
    }] }) });
    expect(result.availability).toBe("available");
    expect(result.records[0]).toMatchObject({ kind: "Notice", summary: "Seeks comment", issuer: "Election Assistance Commission", commentsCloseOn: "2026-05-25", reference: "FR Doc. 2026-07930" });
  });
  it("reports unavailability instead of throwing", async () => {
    expect((await searchFederalRegister("x", { fetchImpl: json({}, 500) })).availability).toBe("unavailable");
  });
});

describe("searchCourtCases", () => {
  it("needs a token", async () => {
    expect(await searchCourtCases("x", { token: "" })).toMatchObject({ availability: "unavailable" });
  });
  it("maps opinions to absolute links", async () => {
    const result = await searchCourtCases("voting", { token: "t", fetchImpl: json({ results: [{
      cluster_id: 1, caseName: "Doe v. Roe", court: "Supreme Court of the United States", dateFiled: "2024-06-01",
      absolute_url: "/opinion/1/doe-v-roe/", citation: ["600 U.S. 1"], opinions: [{ snippet: "the <mark>voting</mark> right" }],
    }] }) });
    expect(result.records[0]).toMatchObject({ title: "Doe v. Roe", reference: "600 U.S. 1", summary: "the voting right", url: "https://www.courtlistener.com/opinion/1/doe-v-roe/" });
  });
});
