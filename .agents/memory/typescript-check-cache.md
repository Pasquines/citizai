---
name: TypeScript check cache
description: A stale incremental TypeScript diagnostic survived a compiler target change.
---

An incremental type check can continue reporting old target-dependent errors after the compiler target is updated, even when the effective configuration shows the new target and a non-incremental check passes.

**Why:** A cached diagnostic about iterating a Set under ES5 persisted after moving the target to a modern version; a fresh check passed. For release gating, a reliable fresh check is more important than incremental speed.

**How to apply:** If diagnostics contradict the effective compiler settings, compare against a non-incremental check before changing valid source code. Prefer disabling incremental mode for a check command if its cached diagnostics remain stale.