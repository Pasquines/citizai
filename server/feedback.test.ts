// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("./db", () => ({ db: {} }));
import { allowFeedback, clearFeedbackLimits, feedbackSchema, postToTrello, trelloComment } from "./feedback";

describe("feedback", () => {
  afterEach(() => { clearFeedbackLimits(); vi.unstubAllEnvs(); });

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
});
