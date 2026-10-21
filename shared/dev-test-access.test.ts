// @vitest-environment node
import { describe, expect, it } from "vitest";
import { assertDevelopmentTestAccess } from "../e2e/dev-only";

// Synthetic prefixes only, not real credentials.
const development = {
  NODE_ENV: "development", CLERK_SECRET_KEY: "sk_test_fixture",
  CLERK_PUBLISHABLE_KEY: "pk_test_fixture", REPLIT_DEV_DOMAIN: "fixture.replit.dev",
};
describe("development test access safety gates", () => {
  it("accepts only this development preview or local development port", () => {
    expect(assertDevelopmentTestAccess(development)).toBe("https://fixture.replit.dev");
    expect(assertDevelopmentTestAccess(development, "http://127.0.0.1:5000")).toBe("http://127.0.0.1:5000");
  });
  it.each(["production", "test", "", undefined])("rejects NODE_ENV=%s", NODE_ENV => {
    expect(() => assertDevelopmentTestAccess({ ...development, NODE_ENV })).toThrow();
  });
  it("rejects deployment flags even if NODE_ENV was overridden", () => {
    expect(() => assertDevelopmentTestAccess({ ...development, REPLIT_DEPLOYMENT: "1" })).toThrow();
  });
  it("uses the deployment flag, not ambiguous workspace environment metadata", () => {
    expect(assertDevelopmentTestAccess({ ...development, REPLIT_ENVIRONMENT: "production" }))
      .toBe("https://fixture.replit.dev");
  });
  it("rejects production, mixed-instance, or missing Clerk keys", () => {
    for (const keys of [
      { CLERK_SECRET_KEY: "sk_live_fixture" }, { CLERK_PUBLISHABLE_KEY: "pk_live_fixture" },
      { CLERK_SECRET_KEY: undefined }, { CLERK_PUBLISHABLE_KEY: undefined },
    ]) expect(() => assertDevelopmentTestAccess({ ...development, ...keys })).toThrow();
  });
  it.each([
    "https://published.replit.app", "https://other.replit.dev", "http://fixture.replit.dev",
    "http://localhost:80", "https://fixture.replit.dev@evil.example", "https://fixture.replit.dev/path",
  ])("rejects published or arbitrary target %s", target => {
    expect(() => assertDevelopmentTestAccess(development, target)).toThrow();
  });
});
