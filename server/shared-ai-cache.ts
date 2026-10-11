import { createHash, randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { db } from "./db";

export const AI_CIVIC_TTL_MS = 3 * 24 * 60 * 60 * 1000;
export const AI_CURRENT_TTL_MS = 6 * 60 * 60 * 1000;
const LEASE_MS = 5 * 60 * 1000;
const WAIT_MS = 3 * 60 * 1000;

export function contentHash(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

export interface AiCacheSpec {
  scope: string;
  entityKey: string;
  contentHash: string;
  language: string;
  // No expiry for article outputs: content changes create a different key.
  ttlMs: number | null;
  valid: (value: unknown) => boolean;
}

export function aiCacheKey(spec: AiCacheSpec): string {
  return contentHash([spec.scope, spec.entityKey, spec.contentHash, spec.language]);
}

export interface AiCacheRepository {
  read(key: string): Promise<unknown | undefined>;
  evict(key: string): Promise<void>;
  acquire(key: string, spec: AiCacheSpec, owner: string): Promise<boolean>;
  write(key: string, owner: string, value: unknown, expiresAt: Date | null): Promise<void>;
  release(key: string, owner: string): Promise<void>;
}

export class DatabaseAiCacheRepository implements AiCacheRepository {
  async read(key: string) {
    const result = await db.execute(sql`
      SELECT payload FROM shared_ai_outputs WHERE cache_key = ${key}
      AND payload IS NOT NULL AND (expires_at IS NULL OR expires_at > now())`);
    return result.rows[0]?.payload ?? undefined;
  }
  async evict(key: string) {
    await db.execute(sql`DELETE FROM shared_ai_outputs WHERE cache_key = ${key} AND lease_owner IS NULL`);
  }
  async acquire(key: string, spec: AiCacheSpec, owner: string) {
    const result = await db.execute(sql`
      INSERT INTO shared_ai_outputs
        (cache_key, scope, entity_key, content_hash, language, lease_owner, lease_until)
      VALUES (${key}, ${spec.scope}, ${spec.entityKey}, ${spec.contentHash},
        ${spec.language}, ${owner}, now() + ${LEASE_MS} * interval '1 millisecond')
      ON CONFLICT (cache_key) DO UPDATE SET lease_owner = ${owner},
        lease_until = now() + ${LEASE_MS} * interval '1 millisecond', updated_at = now()
      WHERE (shared_ai_outputs.lease_until IS NULL OR shared_ai_outputs.lease_until < now())
        AND (shared_ai_outputs.payload IS NULL OR shared_ai_outputs.expires_at <= now())
      RETURNING cache_key`);
    return result.rows.length > 0;
  }
  async write(key: string, owner: string, value: unknown, expiresAt: Date | null) {
    const result = await db.execute(sql`
      UPDATE shared_ai_outputs SET payload = ${JSON.stringify(value)}::jsonb,
        expires_at = ${expiresAt}, lease_owner = NULL, lease_until = NULL, updated_at = now()
      WHERE cache_key = ${key} AND lease_owner = ${owner} RETURNING cache_key`);
    if (!result.rows.length) throw new Error("AI cache generation lease was lost");
  }
  async release(key: string, owner: string) {
    // A failed generation leaves no reusable payload or poisoned placeholder.
    await db.execute(sql`DELETE FROM shared_ai_outputs WHERE cache_key = ${key} AND lease_owner = ${owner}`);
  }
}

export class AiCacheError extends Error {
  constructor(public status: number, public body: object) {
    super("AI output could not be reused or generated");
  }
}

export class SharedAiCache {
  private pending = new Map<string, Promise<{ value: unknown; hit: boolean }>>();
  constructor(private repository: AiCacheRepository) {}

  async getOrGenerate<T>(spec: AiCacheSpec, generate: () => Promise<T>): Promise<{ value: T; hit: boolean }> {
    const key = aiCacheKey(spec);
    const existing = this.pending.get(key);
    if (existing) return { ...(await existing), hit: true } as { value: T; hit: boolean };
    const task = this.run(spec, key, generate);
    this.pending.set(key, task);
    try {
      return await task as { value: T; hit: boolean };
    } finally {
      this.pending.delete(key);
    }
  }

  private async run(spec: AiCacheSpec, key: string, generate: () => Promise<unknown>) {
    const owner = randomUUID();
    const started = Date.now();
    let waitDelay = 50;
    while (Date.now() - started < WAIT_MS) {
      const stored = await this.repository.read(key);
      if (stored !== undefined) {
        if (spec.valid(stored)) return { value: stored, hit: true };
        await this.repository.evict(key);
      }
      if (await this.repository.acquire(key, spec, owner)) {
        let timer: NodeJS.Timeout | undefined;
        let stored = false;
        try {
          const value = await Promise.race([
            generate().catch(error => {
              if (error instanceof AiCacheError) throw error;
              throw new AiCacheError(502, {
                code: "AI_PROVIDER_ERROR", error: "The AI service could not generate this answer. Please try again.",
              });
            }),
            new Promise<never>((_, reject) => {
              timer = setTimeout(() => reject(new AiCacheError(504, {
                code: "AI_TIMEOUT", error: "The AI service took too long. Please try again.",
              })), WAIT_MS);
              timer.unref();
            }),
          ]);
          if (!spec.valid(value)) throw new AiCacheError(502, {
            code: "AI_INVALID_RESPONSE", error: "The AI service returned incomplete information.",
          });
          await this.repository.write(key, owner, value,
            spec.ttlMs === null ? null : new Date(Date.now() + spec.ttlMs));
          stored = true;
          return { value, hit: false };
        } finally {
          if (timer) clearTimeout(timer);
          if (!stored) {
            try { await this.repository.release(key, owner); }
            catch (error) { console.error("[AI cache] failed to release generation lease", error); }
          }
        }
      }
      await new Promise(resolve => setTimeout(resolve, waitDelay));
      waitDelay = Math.min(waitDelay * 2, 1000);
    }
    throw new AiCacheError(503, { code: "AI_CACHE_BUSY", error: "This answer is being generated. Please try again shortly." });
  }
}

export const sharedAiCache = new SharedAiCache(new DatabaseAiCacheRepository());
