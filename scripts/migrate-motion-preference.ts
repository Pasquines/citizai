// Additive development migration. Never run against a published runtime.
import { sql } from "drizzle-orm";
import { db } from "../server/db";

if (process.env.NODE_ENV !== "development" || process.env.REPLIT_DEPLOYMENT) {
  throw new Error("Run this migration only against the configured development database.");
}
await db.execute(sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS reduce_motion boolean NOT NULL DEFAULT false`);
const result = await db.execute(sql`
  SELECT column_name FROM information_schema.columns
  WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'reduce_motion'
`);
if (!result.rows.length) throw new Error("Motion preference migration was not applied.");
console.log("Development motion preference column is ready; existing preferences were preserved.");
process.exit(0);
