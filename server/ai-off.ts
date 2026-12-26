import type { Request, RequestHandler } from "express";
import { getAuth } from "@clerk/express";
import { eq } from "drizzle-orm";
import { aiTurnedOff } from "@shared/ai-assistants";

// "No AI" (Settings → AI buttons): AI requests from a signed-in reader who turned AI off
// are refused, so a stale tab or a shortcut can't use AI for them.

export type AiChoiceLookup = (req: Request) => Promise<unknown>;

/** The signed-in reader's AI choice, or undefined when no one is signed in. */
export const lookupAiChoice: AiChoiceLookup = async req => {
  const auth = getAuth(req);
  if (!auth.userId) return undefined;
  const userId = (auth.sessionClaims?.userId as string | undefined) || auth.userId;
  const [{ db }, { users }] = await Promise.all([import("./db"), import("@shared/schema")]);
  const [row] = await db.select({ aiAssistant: users.aiAssistant }).from(users).where(eq(users.id, userId)).limit(1);
  return row?.aiAssistant;
};

export const AI_OFF_RESPONSE = { code: "AI_OFF", error: "You turned off AI in Settings." } as const;

export function aiOffGuard(isAiRequest: (req: Request) => boolean, lookup: AiChoiceLookup = lookupAiChoice): RequestHandler {
  return async (req, res, next) => {
    if (!isAiRequest(req)) return next();
    try {
      if (aiTurnedOff(await lookup(req))) return res.status(403).json(AI_OFF_RESPONSE);
    } catch (error) {
      // A failed lookup shouldn't block readers who use AI; the request continues as before.
      console.error("AI choice lookup failed:", error);
    }
    next();
  };
}
