#!/usr/bin/env node
// Saves a signed-in Playwright session for ux-climb and ux-score shots.
// Usage: node apps/e2e/scripts/ux-climb-sign-in.mjs <base-url> <out-file>
//
// The qa-family skill launches each instance with an empty database, so the
// Admin this signs in as is the first User: signing up is what creates the
// Household. On an instance that already has them, it signs in instead.
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { chromium } from "@playwright/test";

const [baseURL, outFile] = process.argv.slice(2);
if (!baseURL || !outFile) {
  console.error("usage: ux-climb-sign-in.mjs <base-url> <out-file>");
  process.exit(64);
}

const admin = {
  name: "Ada Lovelace",
  email: "ada@example.com",
  password: "correct horse battery staple",
};
const householdName = "Lovelace Household";
const secondMember = "Alex";

/**
 * A click on a form React has not hydrated yet submits it as a plain GET, so
 * wait for the `__reactFiber$<hash>` property React puts on each node it owns.
 * Written as an expression string because this package's tsconfig has no DOM
 * types.
 */
const HYDRATED = `(() => {
  const node = document.querySelector("form") ?? document.body;
  return Object.keys(node).some((key) => key.startsWith("__reactFiber$"));
})()`;

/** @param {import("@playwright/test").Page} page */
async function hydrated(page) {
  await page.waitForFunction(HYDRATED);
}

const browser = await chromium.launch();
const context = await browser.newContext({ baseURL });
const page = await context.newPage();

try {
  await page.goto("/sign-up");
  await hydrated(page);
  await page.getByLabel("Name", { exact: true }).fill(admin.name);
  await page.getByLabel("Email").fill(admin.email);
  await page.getByLabel("Password").fill(admin.password);
  await page.getByRole("button", { name: "Sign up", exact: true }).click();

  await page
    .waitForURL(/\/(setup)?$/, { timeout: 15000 })
    .catch(() => undefined);

  if (new URL(page.url()).pathname === "/sign-up") {
    // Sign-up was refused, so this User already exists on this instance.
    await page.goto("/sign-in");
    await hydrated(page);
    await page.getByLabel("Email").fill(admin.email);
    await page.getByLabel("Password").fill(admin.password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await page.waitForURL(/\/(setup)?$/, { timeout: 15000 });
  }

  if (new URL(page.url()).pathname === "/setup") {
    await hydrated(page);
    await page.getByLabel("Household name").fill(householdName);
    await page.getByRole("button", { name: "Create Household" }).click();
    await page.waitForURL("/", { timeout: 15000 });
  }

  // A Household with one Member photographs as an empty state, so add a second.
  await page.goto("/members");
  await hydrated(page);
  const listed = page
    .getByRole("list")
    .getByText(secondMember, { exact: true });
  if ((await listed.count()) === 0) {
    await page.getByLabel("Name", { exact: true }).fill(secondMember);
    await page.getByRole("button", { name: "Add Member" }).click();
    await listed.first().waitFor({ timeout: 15000 });
  }

  mkdirSync(dirname(outFile), { recursive: true });
  await context.storageState({ path: outFile });
  console.log(`signed in as ${admin.email}, session saved to ${outFile}`);
} finally {
  await browser.close();
}
