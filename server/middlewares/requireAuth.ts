import { getAuth } from "@clerk/express";
import type { RequestHandler } from "express";
import { eq } from "drizzle-orm";
import { db } from "../db";
import { users, type User } from "@shared/schema";

declare global {
  namespace Express {
    interface Request {
      dbUser?: User;
    }
  }
}

export const requireAuth: RequestHandler = async (req, res, next) => {
  try {
    const auth = getAuth(req);
    if (!auth.userId) return res.status(401).json({ error: "Unauthorized" });
    // The custom session claim is the original subject for migrated accounts.
    // Clerk's native auth.userId is only for Clerk API calls.
    const userId = (auth.sessionClaims?.userId as string | undefined) || auth.userId;
    let [dbUser] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!dbUser) {
      const [inserted] = await db.insert(users).values({ id: userId })
        .onConflictDoNothing().returning();
      dbUser = inserted;
      if (!dbUser) {
        [dbUser] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
      }
    }
    if (!dbUser) return res.status(403).json({ error: "Access denied" });
    req.dbUser = dbUser;
    next();
  } catch (error) {
    next(error);
  }
};

// Run after requireAuth on /api/user. Express removes the mount prefix from
// req.path, so both /preferences/:userId and /:userId/... are covered.
export const requireOwnedUser: RequestHandler = (req, res, next) => {
  const segments = req.path.split("/").filter(Boolean);
  const requestedId = segments[0] === "preferences" ? segments[1] : segments[0];
  if (requestedId && requestedId !== req.dbUser?.id) {
    return res.status(403).json({ error: "Forbidden" });
  }
  next();
};