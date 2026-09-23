import assert from "node:assert/strict";
import { test } from "node:test";
import express from "express";
import type { Server } from "node:http";
import { requireOwnedUser } from "./requireAuth";

test("Clerk-verified local user may access only their own user routes", async () => {
  const app = express();
  const reached: string[] = [];
  // Mock the result of requireAuth's Clerk session validation and JIT bridge.
  app.use("/api/user", (req, _res, next) => {
    req.dbUser = { id: "owner" } as NonNullable<typeof req.dbUser>;
    next();
  }, requireOwnedUser);
  const respond: express.RequestHandler = (req, res) => {
    reached.push(`${req.method} ${req.path}`);
    res.json({ id: req.params.userId });
  };
  app.get("/api/user/preferences/:userId", respond);
  app.post("/api/user/:userId/complete-onboarding", respond);
  app.post("/api/user/:userId/follow", respond);
  app.delete("/api/user/:userId/follow/:issueId", respond);
  app.get("/api/user/:userId/notifications", respond);
  app.post("/api/user/:userId/notifications/:notificationId/read", respond);
  app.post("/api/user/:userId/notifications/read-all", respond);

  const server: Server = await new Promise(resolve => {
    const listener = app.listen(0, "127.0.0.1", () => resolve(listener));
  });
  try {
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("No test port");
    const base = `http://127.0.0.1:${address.port}`;
    for (const [method, path] of [
      ["GET", "/api/user/preferences/owner"],
      ["POST", "/api/user/owner/complete-onboarding"],
      ["POST", "/api/user/owner/follow"],
      ["DELETE", "/api/user/owner/follow/issue-1"],
      ["GET", "/api/user/owner/notifications"],
      ["POST", "/api/user/owner/notifications/notif-1/read"],
      ["POST", "/api/user/owner/notifications/read-all"],
    ]) {
      const own = await fetch(base + path, { method });
      assert.equal(own.status, 200);
      assert.equal((await own.json()).id, "owner");
      const callsBeforeRejection = reached.length;
      const other = await fetch(base + path.replace("owner", "someone-else"), { method });
      assert.equal(other.status, 403);
      assert.equal(reached.length, callsBeforeRejection, `${method} ${path} reached handler for another user`);
    }
  } finally {
    await new Promise<void>((resolve, reject) => server.close(err => err ? reject(err) : resolve()));
  }
});