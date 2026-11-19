#!/usr/bin/env bash
set -euo pipefail

node .github/scripts/portable-npm-lock.mjs

install_log="$(mktemp)"
trap 'rm -f "$install_log"' EXIT

# --include=dev is intentional: tsx belongs to devDependencies, even though
# the ingestion scripts run unattended. Never depend on npm/npx downloading it.
if ! npm ci --include=dev --ignore-scripts --no-audit --no-fund 2>&1 | tee "$install_log"; then
  echo "::error::Legislative dependency installation failed. Import scripts will not run."
  exit 1
fi

# Some npm crashes have incorrectly returned zero in Actions. Treat the
# reported crash as failure regardless of npm's exit status.
if grep -Eiq 'Exit handler never called|npm (error|ERR!)' "$install_log"; then
  echo "::error::npm reported an error despite returning success. Import scripts will not run."
  exit 1
fi
if [[ ! -x ./node_modules/.bin/tsx ]]; then
  echo "::error::npm did not install the local tsx executable. Import scripts will not run."
  exit 1
fi

./node_modules/.bin/tsx --version

# Transpile/import the actual script dependency tree, not just the CLI entry
# point. This also catches missing esbuild binaries after --ignore-scripts.
# Imports define functions only: no migrations, requests, or ingestion run.
node --import tsx --input-type=module -e '
  await import("./scripts/legislation/territories.ts");
  await import("./scripts/legislation/sessions.ts");
  await import("./server/legislation/repository.ts");
  console.log("Legislative TypeScript runtime and dependencies are ready.");
'
