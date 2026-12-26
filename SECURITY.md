# Security policy

## Report vulnerabilities privately

Email [context@pasquines.us](mailto:context@pasquines.us?subject=Citizai%20security%20report)
with the subject **Citizai security report**.

**Do not open a public issue or pull request for an unaddressed vulnerability,
exposed credential, authentication bypass, or personal-data leak.**

Include, when safe:

- The affected commit/version and component.
- The security impact and a minimal reproduction using a development instance.
- Expected and actual behavior.
- Sanitized evidence and any suggested fix.

Do not send working secrets, session cookies, private keys, real user data or
database dumps. If sensitive material is needed, ask for an appropriate private
exchange method first. Email is not a promise of end-to-end encryption.

Do not test against other people's accounts, production data, or systems you do
not have permission to test. Prefer your own isolated development instance.

## Supported versions and response

Citizai is early-stage software without a stable supported-release series.
Security fixes target the current `main` branch. Reports are handled on a
best-effort basis; no response-time, bounty, or remediation deadline is promised.

Maintainers will assess the report privately, coordinate any fix and necessary
credential rotation, and agree on responsible disclosure where possible. Keep
details private until users have a reasonable opportunity to apply a fix.

## Automated checks

Every pull request runs the type check, tests and a production build (`.github/workflows/checks.yml`).
CodeQL scans the TypeScript code and the workflows on each pull request and weekly
(`.github/workflows/codeql.yml`), and Dependabot opens weekly pull requests for dependency
and GitHub Actions updates (`.github/dependabot.yml`). These help; they don't replace review.

## Credentials and repository history

Use environment secrets, never committed configuration. Browser `VITE_` settings
are public; they must not contain server-side credentials.

If a real credential is exposed, revoke or rotate it at its issuer. Deleting the
latest file does not remove older commits, cached copies or forks. History must
not be rewritten without repository-owner approval and a coordinated plan.

The [pre-announcement scan](docs/security/secret-scan.md) records the scan scope
and reviewed false positives. A clean scanner result is not a guarantee that
the code, history, binary files, or a deployment is secure.
