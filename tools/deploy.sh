#!/usr/bin/env bash
# Checks, builds and publishes the page. Needs deploy.env with 1Password references (Touch ID).  tools/deploy.sh [--dry-run]
set -euo pipefail
cd "$(dirname "$0")/.."
wrangler="${WRANGLER:-node_modules/.bin/wrangler}"
npm run -s check
npm test -s >/dev/null
echo "tests ok"
npm run -s build >/dev/null
"$wrangler" deploy --dry-run >/dev/null
echo "build ok"
[ "${1:-}" = --dry-run ] && exit 0
exec op run --env-file=deploy.env -- "$wrangler" deploy
