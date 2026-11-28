# Development-only signed-in test access

The browser harness uses Clerk's supported testing SDK and real, dedicated
development users. It does not add a website route, a login bypass, or a custom
authentication mode.

## Requirements and guards

- The app is already running against your own isolated development database.
- `NODE_ENV` is exactly `development`.
- `CLERK_SECRET_KEY` is a Clerk development key and the matching publishable key
  (`CLERK_PUBLISHABLE_KEY` or `VITE_CLERK_PUBLISHABLE_KEY`) is a development key.
- `REPLIT_DEPLOYMENT` is not set.
- The target is the local HTTP server on port 5000 or this workspace's exact
  HTTPS `REPLIT_DEV_DOMAIN`, with no credentials, alternate port, path or query.

The guard in `e2e/dev-only.ts` runs before SDK requests. It refuses production
keys and published targets. Never weaken these checks or copy real users'
cookies, data or credentials into tests.

`e2e/clerk-session.ts` creates or reuses an isolated test identity whose private
ownership marker must match this fixture. It uses Clerk testing tokens to
create a genuine signed-in session. It has no committed password and does not
modify the ordinary application sign-in flow.

Clerk keys belong in local environment secrets. No additional test password or
test-user email secret is required by the current harness. Use only your own
development tenant when self-hosting.

## Cost and data warning

The existing `e2e/sidebar.spec.ts` is a historical full audit, **not a cheap unit
test**. It creates/deletes fixture records and includes a live Civic chat request
that can spend Gemini credits. It may exercise other upstream providers.

Do not run that suite as a routine documentation or translation check. Prefer
fixtures, mocks and focused checks. Only run paid-provider cases with explicit
approval, or after adding suitable request mocks; never retry a paid failure
automatically. This repository-preparation work did not run that suite.

When an approved full audit is appropriate:

```sh
# Start the app separately using your private development .env first.
NODE_ENV=development node --env-file=.env --run test:sidebar
```

The Playwright configuration disables traces, videos, screenshots and persisted
authentication state. Ordinary runner output goes under the ignored
`generated-artifacts/sidebar-tests/` directory. Do not commit sessions, tokens,
logs or captures; sanitize any evidence shared in an issue.
