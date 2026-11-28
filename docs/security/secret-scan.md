# Pre-announcement credential scan

Audit date: **2026-11-28**. Target: `Pasquines/citizai`.

## Scope and method

- Gitleaks **8.18.2**, installed from the environment's package collection.
- Non-shallow repository; **399 reachable commits** in the initial audit.
- Fetched all available GitHub branch heads, tags and pull-request heads into
  local review refs before the extended scan. Scanned **all local refs**, not
  just the latest checkout or the default branch.
- Also ran an explicit merge-diff pass with `--diff-merges=first-parent`, covering
  400 reachable commits after the preparation commit. This changes merge
  **diffs**, not revision traversal: all branch commits still remain in scope.
- Default Gitleaks rules, plus the committed `.gitleaks.toml` rules for
  credential-bearing database URLs, Clerk secret keys and explicit secret
  environment assignments. These additions catch low-entropy examples that
  default API-key entropy rules may not flag.
- Inline `gitleaks:allow` comments were not trusted. Secret values were fully
  redacted, and only file/commit/rule/line metadata was used in reported output.
- No credentials were tested against providers. No history was rewritten and no
  key was changed or rotated.

The default-rule scan had **zero findings**. The extended, unfiltered scan had
**ten findings**. The explicit merge-diff view reported **eight locations** with
different commit attribution for the same example material. All **18 locations
across the two views** were reviewed as historical documentation placeholders;
these are not 18 distinct credentials.
The database URL used placeholder username, password and hostname components;
the other matches were template assignments, not provider-issued credentials.
No credential values are reproduced here.

## Reviewed findings

| File | Commit | Line | Type | Assessment |
| --- | --- | --- | --- | --- |
| `.env.example` | `8bc1e616cf0d0261a35e832a3ec9fe1c77161563` | 5 | Environment secret assignment | Example placeholder |
| `README.md` | `8bc1e616cf0d0261a35e832a3ec9fe1c77161563` | 79 | Environment secret assignment | Example placeholder |
| `.env.example` | `6d5cc8837e0de306afff42c5fe0ddc5c313f00d4` | 5 | Environment secret assignment | Example placeholder |
| `README.md` | `6d5cc8837e0de306afff42c5fe0ddc5c313f00d4` | 79 | Environment secret assignment | Example placeholder |
| `README.md` | `40e5c39d66793ad6262bfd219bfc6d7231e175d9` | 67 | Environment secret assignment | Example placeholder |
| `README.md` | `40e5c39d66793ad6262bfd219bfc6d7231e175d9` | 68 | Environment secret assignment | Example placeholder |
| `.env.example` | `6c3aa4d16eeeff082c78f9b575cf562d5eb7c77d` | 5 | Environment secret assignment | Example placeholder |
| `.env.example` | `6c3aa4d16eeeff082c78f9b575cf562d5eb7c77d` | 8 | Environment secret assignment | Example placeholder |
| `.env.example` | `6c3aa4d16eeeff082c78f9b575cf562d5eb7c77d` | 14 | Environment secret assignment | Example placeholder |
| `.env.example` | `6c3aa4d16eeeff082c78f9b575cf562d5eb7c77d` | 2 | Database URL with inline credentials | Example placeholder |
| `.env.example` | `606e107b2635d6b8dce1457e597f43ee8f862d6b` | 5 | Environment secret assignment, merge-diff view | Example placeholder |
| `README.md` | `606e107b2635d6b8dce1457e597f43ee8f862d6b` | 79 | Environment secret assignment, merge-diff view | Example placeholder |
| `README.md` | `c45c58d0964c4fa98bec2ed1ffcfc7f1e651d115` | 67 | Environment secret assignment, merge-diff view | Example placeholder |
| `README.md` | `c45c58d0964c4fa98bec2ed1ffcfc7f1e651d115` | 68 | Environment secret assignment, merge-diff view | Example placeholder |
| `.env.example` | `02c2b47a9ded3ab37f23683f163189206374dc28` | 5 | Environment secret assignment, merge-diff view | Example placeholder |
| `.env.example` | `02c2b47a9ded3ab37f23683f163189206374dc28` | 8 | Environment secret assignment, merge-diff view | Example placeholder |
| `.env.example` | `02c2b47a9ded3ab37f23683f163189206374dc28` | 14 | Environment secret assignment, merge-diff view | Example placeholder |
| `.env.example` | `02c2b47a9ded3ab37f23683f163189206374dc28` | 2 | Database URL with inline credentials, merge-diff view | Example placeholder |

Some matches arise from merge/removed lines; inspect the commit's parent diffs
when the cited line no longer appears in that commit's resulting file.

**Rotation list: none indicated by these findings.** This is not a statement
that every credential ever used by the project is safe. Rotate any actual
credential independently known to have been exposed.
If an example value was actually reused as a deployed credential, replace it;
its appearance in a template does not make that usage safe.

`.gitleaksignore` records only these 18 immutable commit/file/rule/line
fingerprints. It does not exclude whole paths, current `.env` files, or future
findings. A scan using that reviewed list should have no unreviewed findings.
The new `.env.example` contains names and comments with empty values only.

## Repeat the scan

Fetch the repository's branches and tags first; do not use a shallow clone.
Gitleaks 8.18 uses `detect`:

```sh
# Reports may be sensitive even with redaction: keep them local and ignored.
gitleaks detect --source=. --config=.gitleaks.toml \
  --ignore-gitleaks-allow --redact=100 \
  --log-opts="--all --full-history --diff-merges=first-parent"
```

Recent Gitleaks versions offer the equivalent `gitleaks git .` command; consult
the installed version's help. To review acknowledged examples without the reviewed list,
add `--gitleaks-ignore-path=/dev/null` on a POSIX system. That unfiltered scan
intentionally returns a finding exit code for the examples above. Also repeat
without `--diff-merges=first-parent` to reproduce the ordinary-diff view; the
two modes can attribute duplicate example material to different commits.

Any new or unexplained finding is a blocker for making the repository public
until reviewed and, if real, revoked/rotated. Do not add a broad allowlist just
to obtain a zero exit status.

## What this does not cover

- OCR of screenshots, other binary contents, or personal-information review.
- Unfetched/inaccessible remote refs, unreachable objects, GitHub Actions logs
  and artifacts, issues, releases, forks, provider accounts or deployed systems.
- A dependency audit, application penetration test, or proof of security.

The 25 test screenshots were removed from the current tracked tree, **not from
older commits**. Review old images and other historical material for private
information before changing visibility. Removing them from history would
require separate owner approval; this preparation did not rewrite history.

## Repository cleanup

| Item | Before | Prepared tree |
| --- | --- | --- |
| Tracked root test screenshots | 25, totaling 2,906,830 bytes | 0; local copies retained and ignored |
| Tracked test/build output folders | 0 | 0; existing exclusions retained |
| Required original Citizai mark | Untracked | Tracked so clean clones can build |
| Replit-internal npm tarball URLs | 119 | Replaced with public registry URLs, same versions and integrity hashes |
| Existing MIT copyright line | Present | Unchanged |

The initial saved-history directory was about 6 MB. It is not expected to shrink
from untracking files because previous commits are intentionally retained. No
checkpoint-speed improvement is claimed.
