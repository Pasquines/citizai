import type { Express, Request } from "express";
import { getAuth } from "@clerk/express";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "./db";

// Citizai's own feedback form (replaces Replit's widget, which made people sign
// in to Replit). Each message is saved here, opened as an issue labeled "feedback"
// on Citizai's public GitHub repository (with emails, phone numbers and names
// removed), and added as a comment on the Citizai Trello card. No account id is
// attached: only what the person typed, the page they were on, and whether they
// were signed in. A reply address, if given, stays in the database and Trello and
// never goes to GitHub.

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

// --- GitHub issues ---------------------------------------------------------------

export const FEEDBACK_REPO = process.env.GITHUB_FEEDBACK_REPO || "Pasquines/citizai";
/** At most this many feedback issues a day; the rest are still saved and sent to Trello. */
export const ISSUES_PER_DAY = Number(process.env.FEEDBACK_ISSUES_PER_DAY) || 30;

// Bounded and anchored so long runs of symbols can't make it slow.
const EMAIL = /(?<![\p{L}\p{N}._%+-])[\p{L}\p{N}._%+-]{1,64}@[\p{L}\p{N}-]{1,63}(?:\.[\p{L}\p{N}-]{1,63}){1,8}/gu;
const PHONE = /(?<![\w/])(?:\+?1[\s.-]?)?(?:\(\d{3}\)|\d{3})[\s.-]?\d{3}[\s.-]?\d{4}(?![\w/])/g;
const NAME_WORD = "[A-ZÁÉÍÓÚÑÜ][\\p{L}'’-]+";
const NAME = `${NAME_WORD}(?:\\s+(?:(?:de|del|la|las|los|y|da|dos|van|von)\\s+){0,2}${NAME_WORD}){0,3}`;
// The introduction is matched in any case; the name after it must be capitalized.
const INTRODUCTION = new RegExp(`\\b([Mm]y name is|MY NAME IS|[Mm]e llamo|ME LLAMO|[Mm]i nombre es|MI NOMBRE ES)\\s+${NAME}`, "gu");
const FULL_NAME = new RegExp(`^${NAME}[.!]?$`, "u");
const CLOSINGS = ["many thanks", "thank you", "best regards", "thanks", "best", "regards", "cheers", "sincerely",
  "muchas gracias", "gracias", "saludos", "atentamente", "cordialmente"];

/** Removes email addresses, phone numbers and names from feedback before it's posted publicly.
 *  Names are caught when the person introduces themselves ("my name is…", "me llamo…"), signs off
 *  after a closing ("Thanks,\nAna" or "Gracias, Ana"), or matches the name on their account or the
 *  reply address. */
export function redactPersonalInfo(text: string, knownNames: string[] = []): string {
  let out = text.replace(EMAIL, "[email removed]").replace(PHONE, "[phone removed]");
  out = out.replace(INTRODUCTION, (_whole, intro: string) => `${intro} [name removed]`);
  const names = [...new Set(knownNames.flatMap(name => name.split(/[\s._-]+/)).map(n => n.trim()).filter(n => n.length >= 3 && /^\p{L}+$/u.test(n)))];
  const known = new Set(names.map(name => name.toLocaleLowerCase()));
  if (known.size) out = out.split(/(\p{L}+)/u).map(part => known.has(part.toLocaleLowerCase()) ? "[name removed]" : part).join("");
  const lines = out.split(/\r?\n/);
  const filled = lines.map((line, i) => [line.trim(), i] as const).filter(([line]) => line);
  const closing = (line: string) => CLOSINGS.find(c => line.toLowerCase() === c || line.toLowerCase().startsWith(c) && /^[\s,!.]/.test(line.slice(c.length)));
  const lastLine = filled.at(-1);
  if (lastLine) {
    const [line, i] = lastLine;
    const word = closing(line);
    const rest = word ? line.slice(word.length).replace(/^[,!.]?\s+/, "") : "";
    const previous = filled.at(-2);
    if (word && rest && FULL_NAME.test(rest)) lines[i] = `${line.slice(0, word.length)}, [name removed]`;
    else if (/^[-–—~]\s*/.test(line) && FULL_NAME.test(line.replace(/^[-–—~]\s*/, ""))) lines[i] = "— [name removed]";
    else if (previous && closing(previous[0]) && previous[0].length <= 20 && FULL_NAME.test(line)) lines[i] = "[name removed]";
  }
  return lines.join("\n");
}

/** The public GitHub issue: a short title and the redacted message in a code block, so nothing in
 *  it can mention people, load images or turn into links. */
export function githubIssue(feedback: Feedback, signedIn: boolean, knownNames: string[] = [], at = new Date()) {
  const message = redactPersonalInfo(feedback.message, [...knownNames, ...(feedback.email ? [feedback.email.split("@")[0]] : [])]);
  const firstLine = message.split(/\r?\n/).find(line => line.trim())?.trim() ?? "";
  const title = `Feedback: ${firstLine.length > 70 ? `${firstLine.slice(0, 69).trimEnd()}…` : firstLine}`.replace(/@/g, "＠");
  const longestTicks = Math.max(2, ...[...message.matchAll(/`+/g)].map(m => m[0].length));
  const fence = "`".repeat(longestTicks + 1);
  const body = [
    "Sent with the feedback form on citiz.ai. Email addresses, phone numbers and names were removed before posting.",
    "",
    `${fence}text`,
    message,
    fence,
    "",
    `- Page: \`${(feedback.page || "/").replace(/`/g, "")}\``,
    `- Signed in: ${signedIn ? "yes" : "no"}`,
    `- Reply address: ${feedback.email ? "given (kept private, not posted here)" : "none"}`,
    `- Sent: ${at.toISOString().slice(0, 16).replace("T", " ")} UTC`,
  ].join("\n");
  return { title, body, labels: ["feedback"] };
}

export type IssueResult = { status: "sent"; url: string } | { status: "not configured" | "failed" | "daily limit" };

let issuesToday = { day: "", count: 0 };
export function clearIssueCount() { issuesToday = { day: "", count: 0 }; }

export async function openGitHubIssue(issue: { title: string; body: string; labels: string[]; assignees?: string[] }, fetchImpl: typeof fetch = fetch, now = new Date()): Promise<IssueResult> {
  const token = process.env.GITHUB_ISSUES_TOKEN;
  if (!token) return { status: "not configured" };
  const day = now.toISOString().slice(0, 10);
  if (issuesToday.day !== day) issuesToday = { day, count: 0 };
  if (issuesToday.count >= ISSUES_PER_DAY) return { status: "daily limit" };
  issuesToday.count++;
  try {
    const response = await fetchImpl(`https://api.github.com/repos/${FEEDBACK_REPO}/issues`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28",
        "Content-Type": "application/json", "User-Agent": "Citizai feedback (+https://citiz.ai)",
      },
      body: JSON.stringify(issue),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) return { status: "failed" };
    const created = await response.json() as { html_url?: string };
    return created.html_url ? { status: "sent", url: created.html_url } : { status: "failed" };
  } catch {
    return { status: "failed" };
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

/** The signed-in sender's own name, so it can be removed if they typed it. Never posted. */
async function accountNames(id: string | null): Promise<string[]> {
  if (!id || !process.env.DATABASE_URL) return [];
  try {
    const result = await db.execute(sql`SELECT first_name, last_name, name FROM users WHERE id = ${id} LIMIT 1`);
    const row = result.rows[0] as { first_name?: string | null; last_name?: string | null; name?: string | null } | undefined;
    return [row?.first_name, row?.last_name, row?.name].filter((n): n is string => !!n);
  } catch {
    return [];
  }
}

export async function registerFeedback(app: Express) {
  if (process.env.DATABASE_URL) {
    await db.execute(sql`CREATE TABLE IF NOT EXISTS feedback (id serial PRIMARY KEY, message text NOT NULL, email text, page text,
      signed_in boolean NOT NULL DEFAULT false, trello text, created_at timestamp DEFAULT now())`);
    await db.execute(sql`ALTER TABLE feedback ADD COLUMN IF NOT EXISTS github text`);
  }
  app.post("/api/feedback", async (req, res) => {
    const parsed = feedbackSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Write a few words of feedback (up to 2,000 characters)." });
    if (!allowFeedback(visitorKey(req))) return res.status(429).json({ error: "Thanks! You've sent several messages. Try again in a few minutes." });
    const feedback = parsed.data;
    const isSignedIn = !!userId(req);
    const names = await accountNames(userId(req));
    const [trello, github] = await Promise.all([
      postToTrello(trelloComment(feedback, isSignedIn)),
      openGitHubIssue(githubIssue(feedback, isSignedIn, names)),
    ]);
    const githubNote = github.status === "sent" ? github.url : github.status;
    try {
      if (process.env.DATABASE_URL) {
        await db.execute(sql`INSERT INTO feedback (message, email, page, signed_in, trello, github)
          VALUES (${feedback.message}, ${feedback.email || null}, ${feedback.page ?? null}, ${isSignedIn}, ${trello}, ${githubNote})`);
      }
    } catch (error) {
      console.error("Feedback save error:", error);
      if (trello !== "sent" && github.status !== "sent") return res.status(500).json({ error: "Your feedback couldn't be sent. Email context@pasquines.us instead." });
    }
    if (trello === "failed") console.error("Feedback: Trello comment failed; saved in the feedback table.");
    if (github.status === "failed") console.error("Feedback: GitHub issue failed; saved in the feedback table.");
    res.status(201).json({ received: true });
  });
}
