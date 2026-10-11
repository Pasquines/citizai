---
name: Shared AI cost policy
description: On-demand generation, cross-user reuse boundaries, and failure handling.
---

Generate article AI only on first explicit request, never during RSS ingestion or cache warming for unopened articles. Reuse article analysis until its content changes; translations vary by target language. Reuse generic civic explanations by jurisdiction and topic with a reasonable expiry.

**Why:** The user explicitly asked to reduce Gemini spending without undoing the feed-quality work or producing background outputs nobody requested.

**How to apply:** Preserve the inexpensive RSS snippets and conservative deterministic tags. Do not introduce extra AI work just to populate a cache. Separate shared article/generic content from genuinely personal impact, conversation, situations and drafts.

Persist only validated successes. A failed provider request, empty output, malformed JSON, incomplete result or error envelope must remain retryable, not become cached guidance.

**Why:** The user specifically requires the recent error handling to survive caching changes. Legacy cache comments also overstated retention because second-based values were passed to a millisecond API.

**How to apply:** Validate both generated and stored results, include complete content/query identities and language, and verify duration units rather than trusting descriptive TTL comments.

Standalone serverless-database DDL scripts must explicitly commit and verify persistence through a fresh connection before announcing success.

**Why:** An awaited multi-statement DDL call followed by immediate process exit reported success here, but the new relation was absent in the next process. Explicit transaction completion and independent SQL verification caught and resolved this.

**How to apply:** Treat a migration's own success message as insufficient evidence; confirm the resulting schema from the application's database connection before serving features that require it.
