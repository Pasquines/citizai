import type { RequestHandler } from "express";
import { AiCacheError, sharedAiCache } from "./shared-ai-cache";
import { sharedRequestSpec } from "./ai-cache-policy";

type ValidationError = { code: string; error: string };

// Capture the existing handler's *validated HTTP result*, not raw Gemini text.
// This preserves all per-route contracts, parsing and error handling.
export function sharedAiMiddleware(
  validate: (path: string, value: unknown) => ValidationError | undefined,
): RequestHandler {
  return async (req, res, next) => {
    if (req.method !== "POST") return next();
    const spec = sharedRequestSpec(req.path, req.body ?? {}, value => !validate(req.path, value));
    if (!spec) return next();
    const originalJson = res.json.bind(res);
    try {
      const result = await sharedAiCache.getOrGenerate(spec, () => new Promise((resolve, reject) => {
        // If a reader leaves, finish the already-requested generation once,
        // so another reader doesn't pay for the same work again.
        res.json = ((payload: unknown) => {
          const invalid = res.statusCode < 300 ? validate(req.path, payload) : undefined;
          if (res.statusCode >= 300 || invalid) {
            reject(new AiCacheError(invalid ? 502 : res.statusCode, invalid ?? payload as object));
          } else {
            resolve(payload);
          }
          return res;
        }) as typeof res.json;
        next();
      }));
      res.json = originalJson;
      if (!res.destroyed) {
        res.setHeader("X-AI-Cache", result.hit ? "hit" : "miss");
        console.info(`[AI cache] ${req.path} ${result.hit ? "hit" : "miss"}`);
        originalJson(result.value);
      }
    } catch (error) {
      res.json = originalJson;
      if (res.destroyed) return;
      if (error instanceof AiCacheError) return void originalJson.call(res.status(error.status), error.body);
      console.error(`[AI cache] ${req.path} unavailable`, error);
      originalJson.call(res.status(503), {
        code: "AI_CACHE_UNAVAILABLE", error: "Shared AI storage is unavailable. Please try again.",
      });
    }
  };
}
