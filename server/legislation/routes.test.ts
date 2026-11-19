import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import express from "express";
import type { Server } from "node:http";
vi.mock("./repository", () => ({
  importState: vi.fn(), readBills: vi.fn(async () => []), readSessions: vi.fn(async () => []),
}));
vi.mock("./congress", () => ({ refreshFederal: vi.fn(), parseCitation: vi.fn(() => null) }));
vi.mock("./dc", () => ({ refreshDC: vi.fn() }));
import { registerLegislationRoutes } from "./routes";
import { refreshFederal } from "./congress";
import { readBills, importState } from "./repository";

let server: Server;
let base: string;
beforeAll(async () => {
  const app = express();
  app.use(express.json());
  registerLegislationRoutes(app);
  server = app.listen(0);
  await new Promise<void>(resolve => server.once("listening", resolve));
  base = `http://127.0.0.1:${(server.address() as any).port}`;
});
afterAll(() => new Promise<void>(resolve => server.close(() => resolve())));
beforeEach(() => { vi.clearAllMocks(); vi.mocked(refreshFederal).mockResolvedValue(); });
afterEach(() => vi.unstubAllEnvs());
async function search(body: object) {
  const res = await fetch(`${base}/api/bills/search`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return { status: res.status, body: await res.json() };
}
describe("database-backed legislative routes", () => {
  it("keeps DC unavailable without its key, even if cached records exist", async () => {
    vi.stubEnv("DC_LIMS_API_KEY", undefined);
    const response = await search({ query: "housing", jurisdiction: "dc" });
    expect(response).toMatchObject({ status: 200, body: {
      bills: [], availability: "unavailable", message: "DC legislation is not available yet.",
    } });
    expect(readBills).not.toHaveBeenCalled();
    expect(importState).not.toHaveBeenCalled();
    expect(refreshFederal).not.toHaveBeenCalled();
  });
  it("rejects invalid jurisdictions instead of using an AI fallback", async () => {
    expect((await search({ query: "housing", jurisdiction: "invented" })).status).toBe(400);
    expect(refreshFederal).not.toHaveBeenCalled();
  });
  it("reports unavailable data when a source import fails", async () => {
    vi.mocked(refreshFederal).mockRejectedValueOnce(new Error("Official API unavailable"));
    const response = await search({ query: "housing" });
    expect(response.body).toMatchObject({ availability: "unavailable", bills: [] });
    expect(response.body.message).toContain("could not be refreshed");
  });
  it("only applies federal delegate filters to federal bills", async () => {
    await search({ query: "housing", jurisdiction: "pr", sponsorRegion: "DC" });
    expect(readBills).toHaveBeenCalledWith("pr", "housing", "");
    expect(refreshFederal).not.toHaveBeenCalled();
  });
  it("returns unknown with official sources and no invented update time", async () => {
    const response = await fetch(`${base}/api/legislative-status`);
    const data = await response.json();
    expect(data).toHaveLength(4);
    expect(data.every((r: any) => r.status === "Unknown" && r.sourceUrl.startsWith("https://") && r.lastUpdated === null)).toBe(true);
  });
});
