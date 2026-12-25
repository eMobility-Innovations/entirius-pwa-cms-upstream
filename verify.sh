#!/usr/bin/env bash
# The suite gate: the command REPO-CONTRACT.toml [tests] names and the gate runner executes.
set -euo pipefail
cd "$(dirname "$0")"
echo '== npm ci'
npm ci
echo '== unit tests'
# On the runner's many cores Vitest starts so many workers at once that the first load of the
# component catalogue takes over 10 s, the hook limit of tests/unit/router/globalGuard.spec.js
# (measured 25.12.2026: 1 of 3621 tests red). Fewer workers, same tests, same limits.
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
