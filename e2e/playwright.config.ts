import { defineConfig } from "@playwright/test";
import { assertDevelopmentTestAccess } from "./dev-only";

const baseURL = assertDevelopmentTestAccess();
export default defineConfig({
  testDir: ".",
  testMatch: "sidebar.spec.ts",
  workers: 1,
  retries: 0,
  timeout: 240_000,
  // Auth cookies/tokens can occur in traces. Do not persist any auth state.
  use: { baseURL, headless: true, trace: "off", screenshot: "off", video: "off" },
  outputDir: "../generated-artifacts/sidebar-tests",
  reporter: [["list"]],
});
