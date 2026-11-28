---
name: Merge-inclusive credential scans
description: Avoid missing merge resolution changes when scanning all repository history.
---

All-ref credential scans must explicitly include merge diffs, not only select all refs.

**Why:** `--all` controls revision selection, while ordinary log patch views can omit merge-resolution changes. Diff modes can attribute the same historical material to different commits.

**How to apply:** Include a pass using `--all --full-history --diff-merges=first-parent`; do not use the `--first-parent` revision-walk option, which would omit branch commits. Reconcile findings by source metadata, review actual candidates without printing values, and allowlist only verified immutable fingerprints.

Check the installed scanner's command syntax before running it. The workspace's Gitleaks 8.18.2 uses `detect` for history and `protect --staged` for staged changes, not the newer `git` subcommand.

**Why:** Examples for newer Gitleaks versions can fail before scanning anything. A missing report is not a clean scan.

**How to apply:** Use the installed CLI's supported history command with the merge-inclusive log options above, and verify its exit status and redacted report before pushing.
