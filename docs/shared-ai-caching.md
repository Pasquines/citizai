# Shared AI caching and cost review

## What changed

- Validated, user-independent outputs persist in the existing PostgreSQL database. Cache hits survive app restarts and are shared across users.
- Generic civic guidance is explicitly opted in by topic. Cache identity includes jurisdiction, topic, language and relevant public query inputs. General explanations expire after **3 days**; time-sensitive elections, meetings, alerts and public searches expire after **6 hours**.
- Article summaries and fact-checks are analyzed once in the article's original language. Requests in other supported languages translate the shared result, rather than analyzing it again. Translations use the entire content and target language, with SHA-256 keys rather than truncated text prefixes.
- Article outputs have **no time-based expiry**. Changed title/excerpt/source content creates a new content identity; changing only the publication date does not.
- The demand-only `POST /api/articles/:articleId/ai` accepts `kind` (`summary`, `translation`, `topics`, `digest-block`, `fact-check`) and optional `language` (`en`, `es`, `fr`, `de`, `pt`). It reads canonical stored article content, not caller-supplied article overrides.
- Feed snippets and topic labels remain the existing RSS/deterministic implementation. No Gemini calls were added to RSS fetching, feed loading, cards, or background jobs. The cached topic/digest building blocks also use that existing text without generating extra AI.
- The existing translation API uses shared persistence. Weekly digests reuse cached article blocks and make only their genuinely personalized final AI call; final digest caching remains private to the authenticated user and full inputs.
- Personal impact, chat, user situations, drafts and other individual advice are not placed in shared storage. Obsolete process-local AI caches are bypassed, avoiding missing-language/truncated-input collisions. The correctly keyed private digest cache is retained.
- Same-key requests are coalesced in-process and protected by atomic database generation leases across instances. Only successful, schema-validated results are stored. Empty text, malformed JSON, incomplete collections, provider errors and error envelopes remain failures; subsequent requests can retry.
- Cache/storage failures fail explicitly instead of silently calling Gemini repeatedly. Responses expose `X-AI-Cache: hit|miss`, and shared-route hit/miss events are logged without profile information.

## Rough pre-change call contributors

This is a **code-based estimate, not a measured traffic ranking**. Historical Gemini call/token counts were not recorded.

1. **Generic rights, services and jurisdiction guidance:** the largest potential repeat-call group. The pre-change route file had roughly **350 Gemini handler registrations**, including duplicates, and more than **320 distinct location/language-only civic tools**. Most used nominal “24-hour” memory caches with `86400`, but the utility expects milliseconds: actual retention was only **86.4 seconds**. A restart erased all entries.
2. **Repeated public searches and generated digests/briefings:** nominal six-hour values such as `21600` were **21.6 seconds**; twelve-hour values such as `43200` were **43.2 seconds**. Public searches now persist; truly personalized results remain separate.
3. **Translations:** previously process-local and lost on restart. Truncated-prefix keys could also collide between distinct texts. They now reuse the complete text/language result persistently.
4. **Personal impact and chat:** one AI call per interaction remains appropriate because the response depends on the user or conversation.

The stripped-back home from the previous change does **not** automatically request the archived civic widgets. Its ordinary RSS feed and conservative topic tags do not call Gemini. Many optional tools use explicit click-to-generate controls; retaining them in the codebase does not imply they are currently producing calls.

## Verification and schema

The additive table migration was applied to **development only**, using the application's existing database connection. No user/article tables or source catalog were modified, and nothing was published.

For another environment that does not automatically apply the Drizzle schema on publish, apply `migrations/0002_shared_ai_outputs.sql` through its authorized migration process before running this version. Missing cache storage produces an explicit service error, not an uncached model call.

Commands:

```sh
npm test
npm run check
npm run build
node --import tsx scripts/verify-shared-ai-cache.ts
```

The last command verifies real SQL persistence, generation-lease deduplication, expiry and failed-result cleanup using isolated verification keys. It makes **zero Gemini calls** and removes its own fixture rows.
