#!/bin/sh
# Git consumes this output directly; never enable shell tracing here.
case "$1" in
  "Username for 'https://github.com':"*) printf '%s\n' 'x-access-token' ;;
  "Password for 'https://x-access-token@github.com':"*) printf '%s\n' "${GITHUB_TOKEN:?GITHUB_TOKEN must be set securely}" ;;
  *) exit 1 ;;
esac
