---
name: Test runner compatibility
description: Package firewall and Vite peer dependency constraints when adding Vitest.
---

Use a Vitest release compatible with the project's Vite major and accepted by the package firewall rather than selecting a historically compatible but blocked release or blindly installing latest.

**Why:** The older Vite-compatible Vitest release was blocked by a critical-CVE policy, while the latest release required a newer Vite major; the intermediate major installed without changing the app toolchain.

**How to apply:** When updating test dependencies, check both security policy and peer dependencies before considering a broader Vite upgrade.