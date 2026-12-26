import { defineConfig } from "@playwright/test";

import { COMPOSE } from "./tests/compose";

const baseURL = "http://localhost:3000";

export default defineConfig({
  testDir: "./tests",
  timeout: 60_000,
  fullyParallel: false,
  // One worker: the whole suite shares one Compose instance and one
  // SIGNUP_MODE=invite User, so spec files must run in a fixed order
  // (household.spec.ts signs up the only User the passkey test reuses).
  workers: 1,
  reporter: "list",
  use: { baseURL },
  webServer: {
    command: `${COMPOSE} down --volumes --remove-orphans && ${COMPOSE} up --build --detach --wait`,
    url: `${baseURL}/api/health`,
    reuseExistingServer: false,
    timeout: 180_000,
  },
  globalTeardown: "./tests/global-teardown.ts",
});
