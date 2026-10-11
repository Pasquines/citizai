import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import {
  DatabaseAiCacheRepository, SharedAiCache, aiCacheKey, contentHash, type AiCacheSpec,
} from "../server/shared-ai-cache";

// Real SQL verification, with isolated fixture keys and no Gemini requests.
// Never inserts fake guidance under any actual feature's cache identity.
const repo = new DatabaseAiCacheRepository();
const spec: AiCacheSpec = {
  scope: "verification", entityKey: randomUUID(), contentHash: contentHash("Cache verification"),
  language: "en", ttlMs: null, valid: value => value === "Verification only",
};
const failure = { ...spec, entityKey: `${spec.entityKey}:failure` };
const expiry = { ...spec, entityKey: `${spec.entityKey}:expiry`, ttlMs: 1 };
const keys = [spec, failure, expiry].map(aiCacheKey);
let succeeded = false;
try {
  const first = new SharedAiCache(repo), anotherWorker = new SharedAiCache(new DatabaseAiCacheRepository());
  let calls = 0;
  const generate = async () => {
    calls++;
    await new Promise(resolve => setTimeout(resolve, 20));
    return "Verification only";
  };
  const results = await Promise.all([
    first.getOrGenerate(spec, generate), anotherWorker.getOrGenerate(spec, generate),
  ]);
  assert.equal(calls, 1);
  assert.ok(results.every(result => result.value === "Verification only"));
  assert.equal((await new SharedAiCache(repo).getOrGenerate(spec, generate)).hit, true);
  assert.equal(calls, 1);
  await assert.rejects(first.getOrGenerate(failure, async () => ""));
  assert.equal(await repo.read(aiCacheKey(failure)), undefined);
  await first.getOrGenerate(expiry, generate);
  await new Promise(resolve => setTimeout(resolve, 20));
  await first.getOrGenerate(expiry, generate);
  assert.equal(calls, 3);
  succeeded = true;
  console.log("Real database verification passed: persistence, worker deduplication, expiry, and failure cleanup. Gemini calls: zero.");
} catch (error) {
  console.error("Real database cache verification failed:", error);
} finally {
  for (const key of keys) await repo.evict(key);
  process.exit(succeeded ? 0 : 1);
}
