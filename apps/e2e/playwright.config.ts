import { defineConfig } from "@playwright/test";

const baseURL = "http://localhost:3000";

export default defineConfig({
  testDir: "./tests",
  timeout: 60_000,
  fullyParallel: false,
  reporter: "list",
  use: { baseURL },
  webServer: {
    command:
      "docker compose -f ../../docker-compose.yml down --volumes --remove-orphans && docker compose -f ../../docker-compose.yml up --build --detach --wait",
    url: `${baseURL}/api/health`,
    reuseExistingServer: false,
    timeout: 180_000,
  },
  globalTeardown: "./tests/global-teardown.ts",
});
