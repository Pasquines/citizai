import { sql } from "drizzle-orm";
import { db } from "../db";
import { billRecordSchema, sessionRecordSchema, type BillRecord, type SessionRecord, type Jurisdiction } from "../../shared/legislation";

// Importers write; handlers read through this repository. No user data is stored here.
export async function saveBills(records: BillRecord[]) {
  const parsed = records.map(record => billRecordSchema.parse(record));
  await db.transaction(async tx => {
    for (const record of parsed) {
      await tx.execute(sql`INSERT INTO legislative_records(id,jurisdiction,source_url,fetched_at,payload)
        VALUES(${record.id},${record.jurisdiction},${record.sourceUrl},${record.fetchedAt},${JSON.stringify(record)}::jsonb)
        ON CONFLICT(id) DO UPDATE SET jurisdiction=excluded.jurisdiction,source_url=excluded.source_url,
        fetched_at=excluded.fetched_at,payload=CASE
          WHEN legislative_records.payload->>'sourceUpdatedAt'=excluded.payload->>'sourceUpdatedAt'
            AND excluded.payload->>'sponsor' IS NULL
          THEN excluded.payload || jsonb_build_object('sponsor',legislative_records.payload->'sponsor',
            'sponsorRegion',legislative_records.payload->'sponsorRegion','summary',legislative_records.payload->'summary')
          ELSE excluded.payload END`);
    }
  });
}
/** Drops a jurisdiction's records from a source it no longer uses, after the new source imported. */
export async function removeBillsNotMatching(jurisdiction: Jurisdiction, idPattern: string) {
  await db.execute(sql`DELETE FROM legislative_records WHERE jurisdiction=${jurisdiction} AND id NOT LIKE ${idPattern}`);
}
export async function readBills(jurisdiction: Jurisdiction, query = "", sponsorRegion = "") {
  const result = await db.execute(sql`SELECT payload FROM legislative_records
    WHERE jurisdiction=${jurisdiction}
    AND (${sponsorRegion}='' OR payload->>'sponsorRegion'=${sponsorRegion})
    AND (${query}='' OR strpos(lower(payload->>'title'),lower(${query}))>0
      OR strpos(lower(payload->>'billNumber'),lower(${query}))>0
      OR strpos(lower(payload->>'summary'),lower(${query}))>0)
    ORDER BY COALESCE(payload->>'sourceUpdatedAt',payload->>'introduced', '') DESC, id
    LIMIT 100`);
  return result.rows.flatMap(row => {
    const parsed = billRecordSchema.safeParse(row.payload);
    return parsed.success ? [parsed.data] : [];
  });
}
/** One stored bill by its id, for the public bill pages. */
export async function readBill(id: string): Promise<BillRecord | null> {
  const result = await db.execute(sql`SELECT payload FROM legislative_records WHERE id=${id} LIMIT 1`);
  const parsed = billRecordSchema.safeParse(result.rows[0]?.payload);
  return parsed.success ? parsed.data : null;
}
export async function saveSession(record: SessionRecord) {
  const parsed = sessionRecordSchema.parse(record);
  await db.execute(sql`INSERT INTO legislative_sessions(id,payload) VALUES(${record.id},${JSON.stringify(parsed)}::jsonb)
    ON CONFLICT(id) DO UPDATE SET payload=excluded.payload`);
}
export async function readSessions() {
  const result = await db.execute(sql`SELECT payload FROM legislative_sessions`);
  return result.rows.flatMap(row => {
    const parsed = sessionRecordSchema.safeParse(row.payload);
    return parsed.success ? [parsed.data] : [];
  });
}
export async function importState(id: string) {
  const result = await db.execute(sql`SELECT last_success_at,error,coverage FROM legislative_imports WHERE id=${id}`);
  return result.rows[0];
}
export async function recordImport(id: string, error: string | null, coverage = "") {
  await db.execute(sql`INSERT INTO legislative_imports(id,last_success_at,last_attempt_at,error,coverage)
    VALUES(${id},${error ? null : new Date()},now(),${error},${coverage})
    ON CONFLICT(id) DO UPDATE SET last_attempt_at=now(),error=excluded.error,
    last_success_at=CASE WHEN excluded.error IS NULL THEN excluded.last_success_at ELSE legislative_imports.last_success_at END,
    coverage=CASE WHEN excluded.error IS NULL THEN excluded.coverage ELSE legislative_imports.coverage END`);
}
