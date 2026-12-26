#!/usr/bin/env bash
# Read-only check of one QA instance. Answers whether it is worth driving.
#
#   qa-doctor.sh <worktree-path>
set -uo pipefail

wt=${1:?usage: qa-doctor.sh <worktree-path>}
wt=$(cd "$wt" && pwd)
fail=0
say() { printf '%-22s %s\n' "$1" "$2"; }
bad() { fail=1; say "$1" "$2"; }

if [ -f "$wt/.worktree-port" ]; then
  port=$(cat "$wt/.worktree-port")
  say "port" "$port"
else
  bad "port" "no $wt/.worktree-port"
  exit 1
fi
pg_port=$((port + 20000))
container="family-qa-$port"
inst="$(dirname "$(git -C "$wt" rev-parse --git-common-dir)")/.qa/instances/$port"
say "dev log" "$inst/web.log"

say "commit" "$(git -C "$wt" rev-parse --short HEAD) $(git -C "$wt" status --porcelain | wc -l | tr -d ' ') dirty files"

if [ -n "$(docker ps -q -f "name=^${container}$")" ]; then
  if docker exec "$container" pg_isready -U family >/dev/null 2>&1; then
    say "postgres" "$container accepting connections on $pg_port"
  else
    bad "postgres" "$container is up but pg_isready fails"
  fi
else
  bad "postgres" "no running container named $container"
fi

applied=$(docker exec "$container" psql -U family -d family -At \
  -c 'select count(*) from drizzle.__drizzle_migrations;' 2>/dev/null || echo 0)
ondisk=$(ls "$wt"/packages/db/migrations/*.sql 2>/dev/null | wc -l | tr -d ' ')
if [ "$applied" = "$ondisk" ] && [ "$ondisk" != "0" ]; then
  say "migrations" "$applied of $ondisk applied"
else
  bad "migrations" "$applied applied, $ondisk on disk. Run pnpm db:migrate in $wt"
fi

owner=$(lsof -tiTCP:"$port" -sTCP:LISTEN 2>/dev/null | head -1)
if [ -n "$owner" ]; then
  say "port owner" "pid $owner ($(ps -o comm= -p "$owner" 2>/dev/null))"
else
  bad "port owner" "nothing is listening on $port"
fi

health=$(curl -s --max-time 5 "http://localhost:$port/api/health" 2>/dev/null)
if [ "$health" = '{"status":"ok"}' ]; then
  say "health" "ok"
else
  bad "health" "${health:-no response} from http://localhost:$port/api/health"
fi

if [ -f "$wt/.env" ] && grep -q "localhost:$pg_port" "$wt/.env"; then
  say "env" "$wt/.env points at this instance's Postgres"
  grep -q "^SMTP_HOST=" "$wt/.env" && say "smtp" "on: $(grep '^SMTP_HOST=' "$wt/.env" | cut -d= -f2)" || say "smtp" "off, so email QA Journeys will not run"
  say "signup mode" "$(grep '^SIGNUP_MODE=' "$wt/.env" | cut -d= -f2)"
else
  bad "env" "$wt/.env missing or pointing somewhere else"
fi

cache=${PLAYWRIGHT_BROWSERS_PATH:-$HOME/Library/Caches/ms-playwright}
[ -d "$cache" ] || cache=$HOME/.cache/ms-playwright
if ls "$cache"/chromium* >/dev/null 2>&1; then
  say "playwright" "chromium present in $cache"
else
  bad "playwright" "no chromium. Run: pnpm -F @family/e2e exec playwright install chromium"
fi

[ "$fail" = "0" ] && echo "instance is worth driving" || echo "fix the lines above before driving this instance"
exit "$fail"
