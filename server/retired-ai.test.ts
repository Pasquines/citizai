// @vitest-environment node
import { describe, expect, it } from "vitest";
import { isRetiredAiRoute, KEPT_CIVIC_ROUTES } from "./retired-ai";

describe("retired AI routes", () => {
  it("switches off AI that produces facts", () => {
    for (const path of ["/api/civic/upcoming-deadlines", "/api/civic/fact-check", "/api/civic/report-guidance",
      "/api/civic/taxpayer-receipt", "/api/civic/civics-quiz", "/api/civic-help", "/api/civic-chat", "/api/elections/upcoming"]) {
      expect(isRetiredAiRoute(path), path).toBe(true);
    }
  });

  it("keeps sourced data and drafting from the reader's words", () => {
    for (const path of KEPT_CIVIC_ROUTES) expect(isRetiredAiRoute(path), path).toBe(false);
    for (const path of ["/api/bills/search", "/api/digest", "/api/translate", "/api/articles/1/ai", "/api/articles/1/analyze-impact", "/api/civic-events"]) {
      expect(isRetiredAiRoute(path), path).toBe(false);
    }
  });
});
