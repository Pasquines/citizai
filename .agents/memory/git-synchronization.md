---
name: Required GitHub synchronization
description: Standing synchronization rule for Pasquines/citizai main and independent upstream verification.
---

At the start of every task, pull the latest GitHub `Pasquines/citizai` branch `main` and merge it before making changes. At the end of every completed task, push to GitHub `main`. Never force-push and never commit secrets.

**Why:** The user requires this. Other contributors, including Claude, may push changes there, and scheduled legislative imports run the GitHub checkout rather than unpushed local code.

**How to apply:** Fetch and merge, preserving contributors' commits and any uncommitted work; do not rebase or rewrite shared history. Use the `GITHUB_TOKEN` Replit Secret through a runtime credential helper, never a credential-bearing URL, committed file, or log. Scan outgoing changes for secrets before pushing. If synchronization is blocked, report the blocker rather than claiming completion.

Git transport and direct GitHub API requests can use different authentication paths. Normal GitHub URLs may be redirected through an internal Git endpoint; a failed direct-token request does not prove that the authorized Git transport is unusable.

**Why:** Independent verification through an already-authorized GitHub connection can establish the actual upstream branch state even when direct token authentication fails.

**How to apply:** Verify the resulting upstream `main` SHA through GitHub itself (an authorized GitHub API connection is suitable), rather than assuming a local tracking ref or an internal endpoint proves the push reached GitHub. Never extract connector credentials.
