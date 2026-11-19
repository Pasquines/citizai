import { readFile } from "node:fs/promises";
import { sql } from "drizzle-orm";
import { db } from "../server/db";

const statements = (await readFile(new URL("../migrations/0003_official_legislation.sql", import.meta.url), "utf8"))
  .split(";").map(statement => statement.trim()).filter(Boolean);
await db.transaction(async tx => {
  for (const statement of statements) await tx.execute(sql.raw(statement));
});
const result = await db.execute(sql`SELECT to_regclass('legislative_records') AS records,
  to_regclass('legislative_sessions') AS sessions, to_regclass('legislative_imports') AS imports`);
if (!result.rows[0]?.records || !result.rows[0]?.sessions || !result.rows[0]?.imports) throw new Error("Legislation migration verification failed");
console.log("Official legislative tables verified.");
process.exit(0);
