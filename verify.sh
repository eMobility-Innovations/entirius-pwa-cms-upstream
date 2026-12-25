#!/usr/bin/env bash
# The suite gate: the command REPO-CONTRACT.toml [tests] names and the gate runner executes.
set -euo pipefail
cd "$(dirname "$0")"
echo '== npm ci'
npm ci
echo '== unit tests'
# Measured 25.12.2026 without a worker limit: 1 of 3621 tests red, a hook of
# tests/unit/router/globalGuard.spec.js over its 10 s limit. Likely cause, not proven: many
# workers at once slow the first load of the component catalogue. Same tests, same limits.
# If it comes back, repair the slow load; do not lower the workers again.
npm run test:unit -- --maxWorkers=12
echo '== production build'
# A public fixture, unless the caller supplies deployment settings.
export VUE_APP_API_URL="${VUE_APP_API_URL:-https://api.cms-build.example.test}"
export VUE_APP_CHANNEL="${VUE_APP_CHANNEL:-build-fixture}"
build_directory="$(mktemp -d "${TMPDIR:-/tmp}/cms-verify.XXXXXX")"
trap 'rm -rf -- "$build_directory"' EXIT
npm run build -- --dest "$build_directory"
test -s "$build_directory/index.html"
echo '== all green'
