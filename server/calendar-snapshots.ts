import { sql } from "drizzle-orm";

// The last good read of an official calendar that's slow or sometimes down (open-dc.gov), kept in the
// database so a restart or a bad day doesn't empty it. Public data only: no readers' information.

type Db = { execute: (query: ReturnType<typeof sql>) => Promise<{ rows: Array<Record<string, unknown>> }> };
export type StoredRead = { fetchedAt: number; data: unknown };

export function calendarSnapshotStore(db: Db, source: string) {
  let ready: Promise<unknown> | null = null;
  const table = () => (ready ??= db.execute(sql`CREATE TABLE IF NOT EXISTS official_calendar_snapshots (
    source text PRIMARY KEY,
    fetched_at timestamptz NOT NULL,
    data jsonb NOT NULL
  )`).catch(error => { ready = null; throw error; }));
  return {
    async read(): Promise<StoredRead | null> {
      await table();
      const { rows } = await db.execute(sql`SELECT fetched_at, data FROM official_calendar_snapshots WHERE source = ${source}`);
      const row = rows[0];
      return row ? { fetchedAt: new Date(row.fetched_at as string).getTime(), data: row.data } : null;
    },
    async write(read: StoredRead): Promise<void> {
      await table();
      await db.execute(sql`INSERT INTO official_calendar_snapshots (source, fetched_at, data)
        VALUES (${source}, ${new Date(read.fetchedAt).toISOString()}, ${JSON.stringify(read.data)}::jsonb)
        ON CONFLICT (source) DO UPDATE SET fetched_at = EXCLUDED.fetched_at, data = EXCLUDED.data`);
    },
  };
}
