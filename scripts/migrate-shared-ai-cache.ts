// Additive migration using the application's existing development connection.
// No database replacement, broad schema push, or production deployment.
import { readFile } from "node:fs/promises";
import { sql } from "drizzle-orm";
import { db } from "../server/db";

const statements = (await readFile(new URL("../migrations/0002_shared_ai_outputs.sql", import.meta.url), "utf8"))
  .split(";").map(statement => statement.trim()).filter(Boolean);
await db.transaction(async tx => {
  for (const statement of statements) await tx.execute(sql.raw(statement));
});
const result = await db.execute(sql`SELECT to_regclass('shared_ai_outputs') AS cache_table`);
if (!result.rows[0]?.cache_table) throw new Error("Shared AI cache migration did not create its table.");
console.log("Shared AI output cache table is ready.");
process.exit(0);
