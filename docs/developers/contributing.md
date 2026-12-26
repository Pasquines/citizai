# Contributing

Small, focused contributions are welcome: bug fixes, accessibility improvements,
English/Spanish interface translations, documentation, and verified data sources.
Read the [README](https://github.com/Pasquines/citizai/blob/main/README.md) for current capabilities and setup; discuss larger
changes in an issue before starting them.

## Set up safely

1. Fork and clone the repository, then create a branch from `main`.
2. Follow the README's Node 24 installation and `.env.example` instructions.
3. Use your own development database and Clerk application. Never copy production
   user data or credentials into a development environment.
4. Load `.env` explicitly, for example `node --env-file=.env --run dev`.
   Only run schema-writing commands against a database you intend to change.

## Make a focused change

- Use TypeScript and the existing component, validation and storage patterns.
- Preserve English and Spanish interface behavior; do not automatically translate
  user writing, journalism, bill text, or resource content.
- Keep semantic headings, visible keyboard focus, readable contrast, 44px touch
  targets and reduced-motion behavior.
- Reuse shared motion tokens rather than introducing distracting animation.
- Put runtime assets in `client/public/` or an explicitly tracked, used asset
  location. Keep test output in ignored `generated-artifacts/`.
- Do not commit `.env`, credentials, browser sessions, logs, screenshots or builds.
  Redact sensitive information from any evidence shared in an issue.

## Legislative and newsroom sources

Read [docs/legislative-sources.md](../legislative-sources.md) before changing an
importer. Use official sources for legislative facts, preserve source URLs and
retrieval times, and show unavailable/unknown instead of inventing records.
AI may only summarize official text actually retrieved.

HTML scraping and scheduled imports belong in GitHub Actions, not application
timers. Respect robots.txt, identify the bot, rate-limit requests, preserve earlier
records on failure, and add saved-response fixture tests. Do not download blocked
documents or use headless browsing to bypass source restrictions.

Suggest new RSS or data sources through the data-source issue template. A
suggestion is not approval to alter an externally maintained source catalog.
Respect publishers' rights and link to their reporting.

## Check and submit

```sh
npm run check
npm test
npm run build
node --test scripts/security/repository-readiness.test.mjs
```

Use mocks and fixtures: tests must not spend money on live AI calls or modify real
user data. The signed-in browser harness is development-only, uses a dedicated
Clerk test user, and refuses production keys and published targets. See
[development-test-access.md](../development-test-access.md); never add an auth
bypass to make a test pass.

Before opening a pull request, scan your history with Gitleaks using the commands
in [the secret-scan report](../security/secret-scan.md). Keep reports local and
fully redacted. Do not broadly allowlist files to silence a finding.

Explain the problem, scope, test results and any remaining limits in your pull
request. Include sanitized UI evidence when useful, without committing captures.

## Community and security

Participation follows the [Contributor Covenant](https://github.com/Pasquines/citizai/blob/main/CODE_OF_CONDUCT.md).
Report vulnerabilities privately using [SECURITY.md](https://github.com/Pasquines/citizai/blob/main/SECURITY.md), not public
issues. General questions and corrections can go to context@pasquines.us.

Contributions are licensed under the project's [MIT License](https://github.com/Pasquines/citizai/blob/main/LICENSE).
