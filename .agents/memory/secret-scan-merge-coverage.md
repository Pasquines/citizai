---
name: Merge-inclusive credential scans
description: Avoid missing merge resolution changes when scanning all repository history.
---

All-ref credential scans must explicitly include merge diffs, not only select all refs.

**Why:** `--all` controls revision selection, while ordinary log patch views can omit merge-resolution changes. Diff modes can attribute the same historical material to different commits.

**How to apply:** Include a pass using `--all --full-history --diff-merges=first-parent`; do not use the `--first-parent` revision-walk option, which would omit branch commits. Reconcile findings by source metadata, review actual candidates without printing values, and allowlist only verified immutable fingerprints.
