// @vitest-environment node
import { describe, expect, it } from "vitest";
import { isAdminEmail, usageEvent } from "./usage";

describe("usage", () => {
  it("names features without ids or content", () => {
    expect(usageEvent("POST", "/api/articles/abc-123/analyze-impact")).toBe("How does this impact me (AI)");
    expect(usageEvent("GET", "/api/weather/alerts/pr")).toBe("Weather alerts");
    expect(usageEvent("POST", "/api/user/u1/positions")).toBe("Position saved");
    expect(usageEvent("GET", "/api/user/preferences/u1")).toBeNull();
    expect(usageEvent("GET", "/api/articles/abc-123/analyze-impact")).toBeNull();
  });

  it("lets in only the listed addresses, or Pasquines addresses by default", () => {
    expect(isAdminEmail("Context@Pasquines.us", "")).toBe(true);
    expect(isAdminEmail("someone@gmail.com", "")).toBe(false);
    expect(isAdminEmail("pasquines.us@gmail.com", "pasquines.us@gmail.com, wvelez@pasquines.us")).toBe(true);
    expect(isAdminEmail("other@pasquines.us", "pasquines.us@gmail.com")).toBe(false);
    expect(isAdminEmail("x@notpasquines.us.evil.com", "")).toBe(false);
  });
});
