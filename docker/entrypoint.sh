#!/bin/sh
set -eu

migrate() {
  node_modules/.bin/tsx packages/db/src/migrate-cli.ts
}

case "${1:-}" in
  web)
    migrate
    exec node apps/web/server.js
    ;;
  worker)
    exec node_modules/.bin/tsx packages/worker/src/index.ts
    ;;
  realtime)
    exec node_modules/.bin/tsx packages/worker/src/realtime.ts
    ;;
  migrate)
    migrate
    ;;
  *)
    echo "Usage: entrypoint.sh {web|worker|realtime|migrate}" >&2
    exit 1
    ;;
esac
