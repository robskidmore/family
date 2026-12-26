#!/usr/bin/env bash
# Starts one QA instance of @family/web: its own Postgres container, its own
# .env, migrations, and a dev server on the worktree's port. Idempotent.
#
#   qa-up.sh <worktree-path> [--reset]
#
# --reset drops the schema and re-migrates, so the QA Journey starts from an
# empty database. SIGNUP_MODE, SMTP_HOST, SMTP_PORT and SMTP_FROM pass through
# from the environment.
set -euo pipefail

wt=${1:?usage: qa-up.sh <worktree-path> [--reset]}
reset=${2:-}
wt=$(cd "$wt" && pwd)

if [ ! -f "$wt/.worktree-port" ]; then
  echo "No $wt/.worktree-port. Create the worktree with the atom-own-worktree skill first." >&2
  exit 1
fi
port=$(cat "$wt/.worktree-port")
pg_port=$((port + 20000))
container="family-qa-$port"
# next dev watches the whole workspace, so a log file inside the worktree makes
# Fast Refresh reload the page on every request. Keep run state out of it.
inst="$(dirname "$(git -C "$wt" rev-parse --git-common-dir)")/.qa/instances/$port"

if [ -z "$(docker ps -q -f "name=^${container}$")" ]; then
  docker rm -f "$container" >/dev/null 2>&1 || true
  docker run -d --name "$container" \
    -e POSTGRES_USER=family -e POSTGRES_PASSWORD=family -e POSTGRES_DB=family \
    -p "$pg_port:5432" postgres:18-alpine >/dev/null
  echo "started $container on port $pg_port"
fi

for _ in $(seq 1 60); do
  docker exec "$container" pg_isready -U family >/dev/null 2>&1 && break
  sleep 1
done
docker exec "$container" pg_isready -U family >/dev/null 2>&1 || {
  echo "$container never became ready" >&2
  exit 1
}

cat > "$wt/.env" <<EOF
DATABASE_URL=postgres://family:family@localhost:$pg_port/family
BETTER_AUTH_SECRET=qa-secret-not-for-production-0123456789abcdef
BETTER_AUTH_URL=http://localhost:$port
SIGNUP_MODE=${SIGNUP_MODE:-invite}
EOF
if [ -n "${SMTP_HOST:-}" ]; then
  cat >> "$wt/.env" <<EOF
SMTP_HOST=$SMTP_HOST
SMTP_PORT=${SMTP_PORT:-1025}
SMTP_FROM=${SMTP_FROM:-family@localhost}
EOF
fi

mkdir -p "$inst"

if [ "$reset" = "--reset" ]; then
  docker exec "$container" psql -U family -d family -q \
    -c 'drop schema public cascade; create schema public; drop schema if exists drizzle cascade;' \
    >/dev/null 2>&1
  echo "dropped the schema"
fi

if (cd "$wt" && pnpm db:migrate >"$inst/migrate.log" 2>&1); then
  echo "migrations applied"
else
  echo "migrations failed:" >&2
  tail -20 "$inst/migrate.log" >&2
  exit 1
fi
if [ -f "$inst/web.pid" ] && kill -0 "$(cat "$inst/web.pid")" 2>/dev/null; then
  echo "dev server already running as pid $(cat "$inst/web.pid")"
else
  (cd "$wt" && nohup pnpm -F @family/web dev --port "$port" > "$inst/web.log" 2>&1 & echo $! > "$inst/web.pid")
  echo "dev server started as pid $(cat "$inst/web.pid")"
fi

for _ in $(seq 1 90); do
  [ "$(curl -s -o /dev/null -w '%{http_code}' "http://localhost:$port/api/health")" = "200" ] && break
  sleep 1
done
if [ "$(curl -s "http://localhost:$port/api/health")" != '{"status":"ok"}' ]; then
  echo "health never reported ok. Last log lines:" >&2
  tail -20 "$inst/web.log" >&2
  exit 1
fi

# A cold dev server compiles a route on its first request, and a click that
# lands before React hydrates submits the form as a plain GET. Warming the
# entry routes here keeps the first interaction of a QA Journey honest.
for route in / /sign-up /sign-in /forgot-password; do
  curl -s -o /dev/null "http://localhost:$port$route"
done
echo "warmed / /sign-up /sign-in /forgot-password"

cat <<EOF
ready
  app          http://localhost:$port
  health       http://localhost:$port/api/health
  postgres     postgres://family:family@localhost:$pg_port/family ($container)
  dev log      $inst/web.log
EOF
