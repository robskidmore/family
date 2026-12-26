import { defineConfig } from "@playwright/test";

import { COMPOSE } from "./tests/compose";

const baseURL = "http://localhost:3000";

export default defineConfig({
  testDir: "./tests",
  timeout: 60_000,
  fullyParallel: false,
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
