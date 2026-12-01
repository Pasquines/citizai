import { describe, expect, it } from "vitest";
import { fetchFavicon, openForComment, searchCourtCases, searchFederalRegister } from "./public-records";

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

describe("openForComment", () => {
  const doc = (n: string, title: string, close = "2099-01-01") => ({
    document_number: n, title, type: "Proposed Rule", abstract: null, publication_date: "2026-11-01",
    html_url: `https://www.federalregister.gov/d/${n}`, comments_close_on: close, agencies: [{ name: "EPA" }],
    comment_url: `https://www.regulations.gov/commenton/${n}`,
  });
  it("keeps documents about the place, links to the comment page, and skips closed ones", async () => {
    const fetchImpl = (async (url: string) => new Response(JSON.stringify({ results: decodeURIComponent(url).includes('"Puerto Rico"')
      ? [doc("1", "Air plan approval; Puerto Rico"), doc("2", "Survey of all states"), doc("3", "Puerto Rico dock", "2000-01-01")]
      : [doc("1", "Air plan approval; Puerto Rico"), doc("4", "National rule")] }))) as unknown as typeof fetch;
    const result = await openForComment("pr", fetchImpl);
    expect(result.local.map(d => d.id)).toEqual(["fr-1"]);
    expect(result.local[0].commentUrl).toBe("https://www.regulations.gov/commenton/1");
    expect(result.national.map(d => d.id)).toEqual(["fr-4"]);
  });
});

describe("fetchFavicon", () => {
  it("rejects anything that isn't a hostname", async () => {
    const fetchImpl = (async () => { throw new Error("should not fetch"); }) as unknown as typeof fetch;
    expect(await fetchFavicon("http://169.254.169.254/x", fetchImpl)).toBeNull();
    expect(await fetchFavicon("localhost", fetchImpl)).toBeNull();
  });
  it("returns image bytes and ignores non-images", async () => {
    const image = (async () => new Response(new Uint8Array([1, 2, 3]), { headers: { "content-type": "image/x-icon" } })) as unknown as typeof fetch;
    expect((await fetchFavicon("example-news.org", image))?.type).toBe("image/x-icon");
    const html = (async () => new Response("<html>", { headers: { "content-type": "text/html" } })) as unknown as typeof fetch;
    expect(await fetchFavicon("other-news.org", html)).toBeNull();
  });
});
