---
name: AI list contract drift
description: Why AI response contracts need success fixtures that follow live prompt shapes.
---

When adding validation to an AI-generated list, verify a prompt-conformant response is accepted as well as checking that incomplete JSON is rejected. A failure-only test can pass even if every actual response is rejected.

**Why:** Independent hand-written schemas for many similar civic tools diverged from the prompts and blocked usable guidance. Some duplicate handlers also had incompatible response shapes, so a matching later handler was never reached.

**How to apply:** Compare the first registered handler, its prompt, and the consuming component before declaring fields required. Require rendered collections and values on which the UI invokes methods; allow absent descriptive copy where the UI can display it safely. Include both malformed and prompt-shaped HTTP fixtures for changed endpoints.