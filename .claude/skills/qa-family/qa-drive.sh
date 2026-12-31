#!/usr/bin/env bash
# Runs one QA Journey spec against the live instance in a worktree and writes
# its evidence under <main checkout>/.qa/.
#
#   qa-drive.sh <worktree-path> <spec-file> [more-spec-files...]
#
# Each spec is copied into <worktree>/apps/e2e/tests-qa/ and run with a config
# that has no webServer, so it drives the instance qa-up.sh already started.
# Specs read QA_EVIDENCE_DIR for screenshot paths.
set -euo pipefail

wt=${1:?usage: qa-drive.sh <worktree-path> <spec-file> [more-spec-files...]}
shift
wt=$(cd "$wt" && pwd)
[ "$#" -gt 0 ] || { echo "give at least one spec file" >&2; exit 1; }

port=$(cat "$wt/.worktree-port")
main=$(dirname "$(git -C "$wt" rev-parse --git-common-dir)")
stamp=$(date +%Y%m%d-%H%M%S)
label=$(basename "$1" .spec.ts)
evidence="$main/.qa/$stamp-$label"
mkdir -p "$evidence" "$wt/apps/e2e/tests-qa"

names=()
for spec in "$@"; do
  cp "$spec" "$wt/apps/e2e/tests-qa/$(basename "$spec")"
  names+=("tests-qa/$(basename "$spec")")
done

cat > "$wt/apps/e2e/qa.playwright.config.ts" <<'TS'
import { defineConfig } from "@playwright/test";

/** Drives an instance qa-up.sh already started, so there is no webServer here. */
export default defineConfig({
  testDir: "./tests-qa",
  timeout: 60_000,
  workers: 1,
  reporter: [
    ["list"],
    ["html", { outputFolder: `${process.env.QA_EVIDENCE_DIR}/report`, open: "never" }],
  ],
  outputDir: `${process.env.QA_EVIDENCE_DIR}/artifacts`,
  use: {
    baseURL: `http://localhost:${process.env.QA_PORT}`,
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    trace: "retain-on-failure",
  },
});
TS

set +e
(cd "$wt/apps/e2e" && QA_PORT="$port" QA_EVIDENCE_DIR="$evidence" \
  npx playwright test --config qa.playwright.config.ts "${names[@]}" 2>&1 | tee "$evidence/run.log")
status=${PIPESTATUS[0]}
set -e

echo "evidence: $evidence"
exit "$status"
