import type { Express, Request } from "express";
import { getAuth } from "@clerk/express";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "./db";

// Citizai's own feedback form (replaces Replit's widget, which made people sign
// in to Replit). Each message is saved here and added as a comment on the
// Citizai Trello card. No account id is attached: only what the person typed,
// the page they were on, and whether they were signed in.

export const TRELLO_CARD = process.env.TRELLO_FEEDBACK_CARD || "OFC2TyhC"; // trello.com/c/OFC2TyhC (Citizai)

export const feedbackSchema = z.object({
  message: z.string().trim().min(3).max(2000),
  email: z.string().trim().email().max(200).optional().or(z.literal("")),
  page: z.string().trim().max(200).regex(/^\//).optional(),
});
export type Feedback = z.infer<typeof feedbackSchema>;

/** The Trello comment: the message first, then where it came from. */
export function trelloComment(feedback: Feedback, signedIn: boolean, at = new Date()) {
  const quoted = feedback.message.split(/\r?\n/).map(line => `> ${line}`).join("\n");
  const details = [
    `Page: citiz.ai${feedback.page || "/"}`,
    signedIn ? "Signed in" : "Not signed in",
    feedback.email ? `Reply to: ${feedback.email}` : "No reply address",
    at.toISOString().slice(0, 16).replace("T", " ") + " UTC",
  ].join(" · ");
  return `**Feedback from citiz.ai**\n\n${quoted}\n\n${details}`;
}

export async function postToTrello(text: string, fetchImpl: typeof fetch = fetch): Promise<"sent" | "not configured" | "failed"> {
  const key = process.env.TRELLO_API_KEY;
  const token = process.env.TRELLO_TOKEN;
  if (!key || !token) return "not configured";
  try {
    const url = `https://api.trello.com/1/cards/${encodeURIComponent(TRELLO_CARD)}/actions/comments?key=${encodeURIComponent(key)}&token=${encodeURIComponent(token)}`;
    const response = await fetchImpl(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ text }),
      signal: AbortSignal.timeout(10_000),
    });
    return response.ok ? "sent" : "failed";
  } catch {
    return "failed";
  }
}

// A few messages per visitor per ten minutes, in memory.
const recent = new Map<string, number[]>();
export function allowFeedback(who: string, now = Date.now(), limit = 5, windowMs = 10 * 60 * 1000) {
  const times = (recent.get(who) ?? []).filter(t => now - t < windowMs);
  if (times.length >= limit) { recent.set(who, times); return false; }
  times.push(now);
  recent.set(who, times);
  return true;
}
export function clearFeedbackLimits() { recent.clear(); }

function userId(req: Request) {
  try { return getAuth(req).userId ?? null; } catch { return null; }
}
/** Who to count for the rate limit: the account, else the visitor's address
 *  (the first x-forwarded-for entry, since the app runs behind Replit's proxy). */
function visitorKey(req: Request) {
  const forwarded = String(req.headers["x-forwarded-for"] ?? "").split(",")[0].trim();
  return userId(req) ?? (forwarded || req.ip || "unknown");
}

export async function registerFeedback(app: Express) {
  if (process.env.DATABASE_URL) {
    await db.execute(sql`CREATE TABLE IF NOT EXISTS feedback (id serial PRIMARY KEY, message text NOT NULL, email text, page text,
      signed_in boolean NOT NULL DEFAULT false, trello text, created_at timestamp DEFAULT now())`);
  }
  app.post("/api/feedback", async (req, res) => {
    const parsed = feedbackSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Write a few words of feedback (up to 2,000 characters)." });
    if (!allowFeedback(visitorKey(req))) return res.status(429).json({ error: "Thanks! You've sent several messages. Try again in a few minutes." });
    const feedback = parsed.data;
    const isSignedIn = !!userId(req);
    const trello = await postToTrello(trelloComment(feedback, isSignedIn));
    try {
      if (process.env.DATABASE_URL) {
        await db.execute(sql`INSERT INTO feedback (message, email, page, signed_in, trello)
          VALUES (${feedback.message}, ${feedback.email || null}, ${feedback.page ?? null}, ${isSignedIn}, ${trello})`);
      }
    } catch (error) {
      console.error("Feedback save error:", error);
      if (trello !== "sent") return res.status(500).json({ error: "Your feedback couldn't be sent. Email context@pasquines.us instead." });
    }
    if (trello === "failed") console.error("Feedback: Trello comment failed; saved in the feedback table.");
    res.status(201).json({ received: true });
  });
}
