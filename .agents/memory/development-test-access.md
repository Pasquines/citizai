---
name: Development signed-in testing policy
description: Supported Clerk testing without auth bypasses, production access, or real-user mutations.
---

Agent/browser testing must use Clerk-supported development testing and a separate marked test user. Never add a login bypass or backdoor endpoint, change real sign-in, or use the creator's account/data for tests. Credentials belong in Replit Secrets; tokens and sessions should stay in memory rather than committed or persisted browser-state files.

**Why:** The user explicitly required a durable way to finish signed-in audits after the previous audit stopped without testing any signed-in page. Production isolation and protection of real user data are strict requirements.

**How to apply:** Keep the test harness outside application code and the published snapshot. Require development Node mode, development Clerk keys, the documented non-deployment state, and a workspace/local URL. Do not weaken production protections to get a browser test to pass.

The editor's `REPLIT_ENVIRONMENT` can be `production` even while the normal development workflow runs. It is not a reliable published-runtime detector here.

**Why:** Using it as a deployment guard blocked the supported test runner before any Clerk request. Official Replit docs identify `REPLIT_DEPLOYMENT=1` as the deployment indicator.

**How to apply:** Use the actual deployment flag together with the other independent development gates, not ambiguous environment metadata alone.

Adding a testing SDK must not silently upgrade the application's runtime authentication libraries.

**Why:** Installing the newest testing helper also upgraded the existing Clerk backend/shared packages. A compatible testing release was selected instead to honor the user's requirement to leave real authentication unchanged.

**How to apply:** Inspect lockfile changes as well as direct dependencies; keep test-only packages in development dependencies and choose a compatible helper release.

Prefer the environment's packaged Chromium wrapper over a downloaded browser with manually assembled Nix library paths.

**Why:** Mixing the downloaded browser's system glibc with newer Nix NSS libraries caused navigation-time crashes even though Chromium launched successfully. The packaged wrapper navigated and signed in normally.

**How to apply:** Check that `/repl/tools/bin/chromium` exists and runs before using it as Playwright's executable. Do not override its library paths or alter application runtime settings to fix a test browser.
