// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("./db", () => ({ db: {} }));
import { allowFeedback, clearFeedbackLimits, clearIssueCount, feedbackSchema, githubIssue, ISSUES_PER_DAY, openGitHubIssue, postToTrello, redactPersonalInfo, trelloComment } from "./feedback";

describe("feedback", () => {
  afterEach(() => { clearFeedbackLimits(); clearIssueCount(); vi.unstubAllEnvs(); });

  it("accepts a message, an optional reply address and the page", () => {
    expect(feedbackSchema.safeParse({ message: "The map is slow", email: "", page: "/calendar" }).success).toBe(true);
    expect(feedbackSchema.safeParse({ message: "ok" }).success).toBe(false);
    expect(feedbackSchema.safeParse({ message: "Fine", email: "not-an-email" }).success).toBe(false);
    expect(feedbackSchema.safeParse({ message: "Fine", page: "https://evil.example" }).success).toBe(false);
  });

  it("writes the Trello comment with the message first", () => {
    const text = trelloComment({ message: "Line one\nLine two", email: "a@b.co", page: "/sign-up" }, false, new Date("2026-12-09T22:05:00Z"));
    expect(text).toBe("**Feedback from citiz.ai**\n\n> Line one\n> Line two\n\nPage: citiz.ai/sign-up · Not signed in · Reply to: a@b.co · 2026-12-09 22:05 UTC");
  });

  it("posts to the Citizai card only when the Trello secrets are set", async () => {
    const fetchMock = vi.fn(async () => new Response("{}", { status: 200 }));
    expect(await postToTrello("hi", fetchMock as any)).toBe("not configured");
    vi.stubEnv("TRELLO_API_KEY", "k");
    vi.stubEnv("TRELLO_TOKEN", "t");
    expect(await postToTrello("hi", fetchMock as any)).toBe("sent");
    expect(String((fetchMock.mock.calls[0] as any)[0])).toMatch(/^https:\/\/api\.trello\.com\/1\/cards\/OFC2TyhC\/actions\/comments\?key=k&token=t$/);
    expect(JSON.parse((fetchMock.mock.calls[0] as any)[1].body)).toEqual({ text: "hi" });
  });

  it("limits each visitor to five messages per ten minutes", () => {
    for (let i = 0; i < 5; i++) expect(allowFeedback("ip", i)).toBe(true);
    expect(allowFeedback("ip", 10)).toBe(false);
    expect(allowFeedback("other", 10)).toBe(true);
    expect(allowFeedback("ip", 11 * 60 * 1000)).toBe(true);
  });

  it("removes emails, phone numbers and names before posting publicly", () => {
    expect(redactPersonalInfo("Write me at ana.perez@gmail.com or (787) 555-1234.")).toBe("Write me at [email removed] or [phone removed].");
    expect(redactPersonalInfo("Hi, my name is Ana María Pérez and the map is slow")).toBe("Hi, my name is [name removed] and the map is slow");
    expect(redactPersonalInfo("Hola, me llamo José de la Cruz.")).toBe("Hola, me llamo [name removed].");
    expect(redactPersonalInfo("my name is not important")).toBe("my name is not important");
    expect(redactPersonalInfo("The calendar is great.\n\nThanks,\nAna Pérez")).toBe("The calendar is great.\n\nThanks,\n[name removed]");
    expect(redactPersonalInfo("Funciona bien. Gracias, Luis")).toBe("Funciona bien. Gracias, Luis");
    expect(redactPersonalInfo("Funciona bien.\nGracias, Luis")).toBe("Funciona bien.\nGracias, [name removed]");
    expect(redactPersonalInfo("Thanks for the app")).toBe("Thanks for the app");
    expect(redactPersonalInfo("Bug on bill 2026-123.\n— Marta")).toBe("Bug on bill 2026-123.\n— [name removed]");
    expect(redactPersonalInfo("ana here: the feed is empty for ANA", ["Ana Pérez"])).toBe("[name removed] here: the feed is empty for [name removed]");
    expect(redactPersonalInfo("H.R. 1234 and Act 60 of 2019")).toBe("H.R. 1234 and Act 60 of 2019");
  });

  it("builds the public issue without the reply address, in a code block that can't mention anyone", () => {
    const issue = githubIssue({ message: "@octocat the map ```breaks```\nThanks,\nAna", email: "ana.perez@example.com", page: "/calendar" }, true, [], new Date("2026-12-30T20:00:00Z"));
    expect(issue.labels).toEqual(["feedback"]);
    expect(issue.title).toBe("Feedback: ＠octocat the map ```breaks```");
    expect(issue.body).toContain("````text\n@octocat the map ```breaks```\nThanks,\n[name removed]\n````");
    expect(issue.body).toContain("- Page: `/calendar`");
    expect(issue.body).toContain("- Reply address: given (kept private, not posted here)");
    expect(issue.body).not.toMatch(/ana\.perez|example\.com/i);
    expect(githubIssue({ message: "x".repeat(100) }, false).title).toHaveLength("Feedback: ".length + 70);
  });

  it("opens the issue only with the token set, and at most a set number a day", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ html_url: "https://github.com/Pasquines/citizai/issues/1" }), { status: 201 }));
    const issue = githubIssue({ message: "Slow map" }, false);
    expect(await openGitHubIssue(issue, fetchMock as any)).toEqual({ status: "not configured" });
    vi.stubEnv("GITHUB_ISSUES_TOKEN", "tok");
    expect(await openGitHubIssue(issue, fetchMock as any)).toEqual({ status: "sent", url: "https://github.com/Pasquines/citizai/issues/1" });
    const [url, init] = fetchMock.mock.calls[0] as any;
    expect(url).toBe("https://api.github.com/repos/Pasquines/citizai/issues");
    expect(init.headers.Authorization).toBe("Bearer tok");
    expect(JSON.parse(init.body)).toMatchObject({ title: "Feedback: Slow map", labels: ["feedback"] });
    for (let i = 1; i < ISSUES_PER_DAY; i++) await openGitHubIssue(issue, fetchMock as any);
    expect(await openGitHubIssue(issue, fetchMock as any)).toEqual({ status: "daily limit" });
    expect(await openGitHubIssue(issue, fetchMock as any, new Date(Date.now() + 86_400_000))).toMatchObject({ status: "sent" });
    expect(await openGitHubIssue(issue, (async () => new Response("no", { status: 403 })) as any, new Date(Date.now() + 86_400_000))).toEqual({ status: "failed" });
  });
});
