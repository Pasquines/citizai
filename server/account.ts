import type { Express } from "express";
import { getAuth, clerkClient } from "@clerk/express";
import { sql } from "drizzle-orm";
import { db } from "./db";
import { requireAuth } from "./middlewares/requireAuth";

// Self-serve "download my data" and "delete my account".
// Every table that holds a reader's own data is listed here once, so export and
// deletion can't drift apart. account.test.ts checks this list against
// shared/schema.ts and the tables created at startup.

export const ACCOUNT_TABLES = [
  { table: "saved_article_tags", key: "savedArticleTags", column: "user_id" },
  { table: "notifications", key: "notifications", column: "user_id" },
  { table: "civic_positions", key: "positions", column: "user_id" },
  { table: "issue_reports", key: "issueReports", column: "user_id" },
  { table: "civic_events", key: "eventsYouAdded", column: "created_by" },
  { table: "calendar_sources", key: "importedCalendars", column: "user_id" },
  { table: "source_suggestions", key: "sourcesYouSuggested", column: "user_id" },
  { table: "push_subscriptions", key: "alertDevices", column: "user_id" },
  { table: "push_reminders", key: "phoneReminders", column: "user_id" },
] as const;

type Run = (query: ReturnType<typeof sql>) => Promise<Record<string, unknown>[]>;
const run: Run = async query => (await db.execute(query)).rows as Record<string, unknown>[];

/** The account row as the reader should see it: no password hash, even an empty one. */
export function accountRow(row: Record<string, unknown> | undefined) {
  if (!row) return null;
  const { password: _password, ...rest } = row;
  return rest;
}

export async function exportAccount(userId: string, query: Run = run) {
  const [user] = await query(sql`SELECT * FROM users WHERE id = ${userId}`);
  const data: Record<string, unknown> = {
    exportedAt: new Date().toISOString(),
    about: "Everything Citizai stores for your account. Some tools keep data only in your browser; it's under thisBrowser when you download from the app.",
    account: accountRow(user),
  };
  for (const { table, key, column } of ACCOUNT_TABLES) {
    data[key] = await query(sql`SELECT * FROM ${sql.identifier(table)} WHERE ${sql.identifier(column)} = ${userId}`).catch(() => []);
  }
  return data;
}

/** Deletes everything Citizai stores for the reader, in one transaction. */
export async function deleteAccountData(userId: string) {
  await db.transaction(async tx => {
    // Stories from feeds only this reader added: no one else can see them.
    await tx.execute(sql`DELETE FROM articles a WHERE a.custom_feed_url IS NOT NULL
      AND EXISTS (SELECT 1 FROM users u, json_array_elements(COALESCE(u.custom_sources, '[]'::json)) s WHERE u.id = ${userId} AND s->>'url' = a.custom_feed_url)
      AND NOT EXISTS (SELECT 1 FROM users u, json_array_elements(COALESCE(u.custom_sources, '[]'::json)) s WHERE u.id <> ${userId} AND s->>'url' = a.custom_feed_url)`);
    for (const { table, column } of ACCOUNT_TABLES) {
      await tx.execute(sql`DELETE FROM ${sql.identifier(table)} WHERE ${sql.identifier(column)} = ${userId}`);
    }
    await tx.execute(sql`DELETE FROM users WHERE id = ${userId}`);
  });
}

export function registerAccountRoutes(app: Express) {
  app.get("/api/account/export", requireAuth, async (req, res) => {
    try {
      const data = await exportAccount(req.dbUser!.id);
      res.set("Cache-Control", "no-store")
        .set("Content-Disposition", `attachment; filename="citizai-data-${new Date().toISOString().slice(0, 10)}.json"`)
        .json(data);
    } catch (error) {
      console.error("Account export error:", error);
      res.status(500).json({ error: "Your data couldn't be gathered. Try again, or email context@pasquines.us." });
    }
  });

  app.delete("/api/account", requireAuth, async (req, res) => {
    // The app asks the reader to type DELETE (or BORRAR) first; this guards against stray calls.
    if (!["DELETE", "BORRAR"].includes(String(req.body?.confirm ?? "").trim().toUpperCase())) {
      return res.status(400).json({ error: "Type DELETE to confirm." });
    }
    try {
      await deleteAccountData(req.dbUser!.id);
    } catch (error) {
      console.error("Account delete error:", error);
      return res.status(500).json({ error: "Nothing was deleted. Try again, or email context@pasquines.us." });
    }
    try {
      // The sign-in account lives at Clerk; deleting it also ends every session.
      await clerkClient.users.deleteUser(getAuth(req).userId!);
    } catch (error) {
      console.error("Clerk user delete error:", error);
      return res.status(502).json({ error: "Your Citizai data was deleted, but your sign-in account wasn't. Email context@pasquines.us and we'll remove it.", dataDeleted: true });
    }
    res.json({ deleted: true });
  });
}
