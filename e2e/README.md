# Development-only signed-in sidebar audit

## Motion smoke checks

With the development preview running, use `NODE_ENV=development npx tsx e2e/verify-motion.ts`.
This uses packaged Chromium and the supported, separately owned Clerk test identity.
Only that account's Reduce motion boolean is changed and restored; all other
application writes are blocked. No bill imports or paid AI calls are made.
For public navigation/device/visitor checks only, add `--public-only`; this mode
does not sign in or change account data. Sessions remain in memory.

## Full sidebar audit

Run the normal development application, then:

```sh
PLAYWRIGHT_BROWSERS_PATH=/tmp/playwright-browsers NODE_ENV=development npm run test:sidebar
```

If Chromium is not installed, first run `PLAYWRIGHT_BROWSERS_PATH=/tmp/playwright-browsers npx playwright install chromium`. The browser fixture supplies Replit/Nix library paths only to Chromium's child process, not to Node or the application.

The testing SDK is pinned to a release compatible with the existing runtime Clerk packages; this setup does not upgrade the application's authentication SDKs.

The runner uses Clerk's official [`@clerk/testing/playwright` helpers](https://clerk.com/docs/guides/development/testing/playwright/test-authenticated-flows). It obtains short-lived testing/sign-in tokens using the **existing development Clerk keys in Replit Secrets**. Tokens and browser sessions stay in memory: no passwords, credentials, storage-state files, traces, or videos are created or committed.

The helper creates/reuses a separate passwordless test user in the Clerk development instance. Its synthetic `+clerk_test` identity is generated at runtime and marked with private metadata identifying this project's fixture. Clerk suppresses email delivery for these test addresses. An existing unmarked account is never adopted. Tests must seed and modify only this account's data, and remove any disposable events/actions/saved selections they add.

## Production isolation

- No test routes, cookies accepted as bypasses, app login controls, or changes to normal authentication.
- Refuses to run unless `NODE_ENV` is exactly `development` and Clerk keys are development keys.
- Refuses published runtimes (`REPLIT_DEPLOYMENT`), even with an overridden Node environment.
- Allows only this workspace's HTTPS development hostname or local HTTP port 5000. Published and arbitrary URLs are rejected.
- The whole `e2e/` directory is excluded from publishing via `.replitignore` and is never imported into application code.
- The testing libraries are development dependencies. The normal build/start commands do not invoke the test runner.

`REPLIT_ENVIRONMENT` is not used as a deployment detector: it can read `production` inside this editor. Replit documents `REPLIT_DEPLOYMENT=1` as the published-runtime indicator.

Keep findings free of credentials, cookies and tokens. Generated non-sensitive results belong in ignored `generated-artifacts/`, never in auth-state files.

The full audit makes one real bill search and one real chat request by default. `SIDEBAR_REUSE_BILLS=1` and `SIDEBAR_REUSE_CHAT=1` are diagnostic-only options to reuse previously recorded successful AI checks while investigating another page; do not use them for a fresh regression audit.
