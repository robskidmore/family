#!/usr/bin/env bash
# Stops the QA instance this worktree started: the dev server by its recorded
# pid, then its Postgres container. Leaves the worktree and every evidence
# directory alone.
#
#   qa-down.sh <worktree-path>
set -euo pipefail

wt=${1:?usage: qa-down.sh <worktree-path>}
wt=$(cd "$wt" && pwd)
port=$(cat "$wt/.worktree-port" 2>/dev/null || echo "")
inst="$(dirname "$(git -C "$wt" rev-parse --git-common-dir)")/.qa/instances/$port"

if [ -f "$inst/web.pid" ]; then
  pid=$(cat "$inst/web.pid")
  if kill -0 "$pid" 2>/dev/null; then
    pkill -P "$pid" 2>/dev/null || true
    kill "$pid" 2>/dev/null || true
    for _ in $(seq 1 10); do kill -0 "$pid" 2>/dev/null || break; sleep 1; done
    kill -9 "$pid" 2>/dev/null || true
    echo "stopped dev server pid $pid"
  fi
  rm -f "$inst/web.pid"
fi

# next dev leaves a child holding the port when its parent exits first.
if [ -n "$port" ]; then
  for child in $(lsof -tiTCP:"$port" -sTCP:LISTEN 2>/dev/null); do
    kill "$child" 2>/dev/null || true
  done
fi

if [ -n "$port" ] && [ -n "$(docker ps -aq -f "name=^family-qa-${port}$")" ]; then
  docker rm -f "family-qa-$port" >/dev/null
  echo "removed container family-qa-$port"
fi

echo "worktree and evidence kept. Remove the worktree from the main checkout with:"
echo "  git worktree remove $wt"
