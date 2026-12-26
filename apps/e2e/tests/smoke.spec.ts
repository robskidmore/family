import { execSync } from "node:child_process";
import { expect, test } from "@playwright/test";

const COMPOSE = "docker compose -f ../../docker-compose.yml";

async function waitForLog(service: string, text: string, timeoutMs = 30_000) {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const logs = execSync(`${COMPOSE} logs ${service}`).toString();
    if (logs.includes(text)) return;
    if (Date.now() > deadline) {
      throw new Error(`${service} never logged "${text}"\n${logs}`);
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
}

test("health endpoint reports ok once the database answers", async ({
  request,
}) => {
  const response = await request.get("/api/health");

  expect(response.status()).toBe(200);
  await expect(response.json()).resolves.toEqual({ status: "ok" });
});

test("worker reports ready", async () => {
  await waitForLog("worker", "worker ready");
});

test("realtime reports ready", async () => {
  await waitForLog("realtime", "realtime ready");
});
