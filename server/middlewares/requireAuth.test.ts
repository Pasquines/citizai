import assert from "node:assert/strict";
import { test } from "node:test";
import express from "express";
import type { Server } from "node:http";
import { requireOwnedUser } from "./requireAuth";

test("Clerk-verified local user may access only their own user routes", async () => {
  const app = express();
  // Mock the result of requireAuth's Clerk session validation and JIT bridge.
  app.use("/api/user", (req, _res, next) => {
    req.dbUser = { id: "owner" } as NonNullable<typeof req.dbUser>;
    next();
  }, requireOwnedUser);
  app.get("/api/user/preferences/:userId", (req, res) => res.json({ id: req.params.userId }));
  app.get("/api/user/:userId/notifications", (req, res) => res.json({ id: req.params.userId }));
  app.post("/api/user/:userId/complete-onboarding", (req, res) => res.json({ id: req.params.userId }));

  const server: Server = await new Promise(resolve => {
    const listener = app.listen(0, "127.0.0.1", () => resolve(listener));
  });
  try {
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("No test port");
    const base = `http://127.0.0.1:${address.port}`;
    for (const path of [
      "/api/user/preferences/owner",
      "/api/user/owner/notifications",
    ]) {
      const own = await fetch(base + path);
      assert.equal(own.status, 200);
      assert.equal((await own.json()).id, "owner");
      const other = await fetch(base + path.replace("owner", "someone-else"));
      assert.equal(other.status, 403);
    }
    assert.equal((await fetch(base + "/api/user/owner/complete-onboarding", { method: "POST" })).status, 200);
    assert.equal((await fetch(base + "/api/user/someone-else/complete-onboarding", { method: "POST" })).status, 403);
  } finally {
    await new Promise<void>((resolve, reject) => server.close(err => err ? reject(err) : resolve()));
  }
});