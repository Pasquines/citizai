// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import type { Request, Response } from "express";
import { AI_OFF_RESPONSE, aiOffGuard } from "./ai-off";
import { aiAssistantIds, aiTurnedOff, ownAssistant } from "@shared/ai-assistants";

function run(choice: unknown, path = "/api/civic/enhance-message", fail = false) {
  const isAi = (req: Request) => req.path.startsWith("/api/civic/");
  const guard = aiOffGuard(isAi, async () => { if (fail) throw new Error("db down"); return choice; });
  const res = { status: vi.fn().mockReturnThis(), json: vi.fn().mockReturnThis() } as unknown as Response;
  const next = vi.fn();
  return guard({ path } as Request, res, next).then(() => ({ res, next }));
}

describe("No AI", () => {
  it("is a choice, and not an outside assistant", () => {
    expect(aiAssistantIds).toContain("none");
    expect(aiTurnedOff("none")).toBe(true);
    expect(aiTurnedOff("citizai")).toBe(false);
    expect(ownAssistant("none")).toBeNull();
  });
  it("refuses AI requests from readers who turned AI off", async () => {
    const { res, next } = await run("none");
    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith(AI_OFF_RESPONSE);
    expect(next).not.toHaveBeenCalled();
  });
  it("lets everyone else through, and ignores other requests", async () => {
    for (const choice of ["citizai", "claude", undefined]) expect((await run(choice)).next).toHaveBeenCalled();
    expect((await run("none", "/api/feeds/personalized")).next).toHaveBeenCalled();
  });
  it("doesn't block when the lookup fails", async () => {
    expect((await run("none", "/api/civic/enhance-message", true)).next).toHaveBeenCalled();
  });
});
