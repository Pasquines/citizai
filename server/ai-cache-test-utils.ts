import type { AiCacheRepository, AiCacheSpec } from "./shared-ai-cache";

// Test-only repository. Production always uses the database implementation.
export class TestAiCacheRepository implements AiCacheRepository {
  rows = new Map<string, { value?: unknown; expiresAt: Date | null; owner?: string }>();
  async read(key: string) {
    const row = this.rows.get(key);
    return row && (!row.expiresAt || row.expiresAt.getTime() > Date.now()) ? row.value : undefined;
  }
  async evict(key: string) { if (!this.rows.get(key)?.owner) this.rows.delete(key); }
  async acquire(key: string, _spec: AiCacheSpec, owner: string) {
    const row = this.rows.get(key);
    if (row?.owner || (row?.value !== undefined && (!row.expiresAt || row.expiresAt.getTime() > Date.now()))) return false;
    this.rows.set(key, { ...row, expiresAt: row?.expiresAt ?? null, owner });
    return true;
  }
  async write(key: string, owner: string, value: unknown, expiresAt: Date | null) {
    if (this.rows.get(key)?.owner !== owner) throw new Error("Lease lost");
    this.rows.set(key, { value, expiresAt });
  }
  async release(key: string, owner: string) {
    if (this.rows.get(key)?.owner === owner) this.rows.delete(key);
  }
  clear() { this.rows.clear(); }
}
export const testAiRepository = new TestAiCacheRepository();
