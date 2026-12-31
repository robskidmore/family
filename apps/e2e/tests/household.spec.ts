import { expect, test } from "@playwright/test";

import { ADMIN_STATE } from "./admin-state";

const admin = { name: "Ada Lovelace", email: "ada@example.com" };
const password = "correct horse battery staple";

test.describe.serial("first sign-up and Household setup", () => {
  test("first User signs up and becomes Admin of a new Household", async ({
    page,
  }) => {
    await page.goto("/sign-up");
    await page.getByLabel("Name").fill(admin.name);
    await page.getByLabel("Email").fill(admin.email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign up" }).click();

    await expect(page).toHaveURL("/setup");
    await page.getByLabel("Household name").fill("Lovelace Household");
    await page.getByRole("button", { name: "Create Household" }).click();

    await expect(page).toHaveURL("/");
    await expect(
      page.getByRole("heading", { name: "Lovelace Household" }),
    ).toBeVisible();
  });

  test("a second sign-up without an invite is refused", async ({ page }) => {
    await page.goto("/sign-up");
    await page.getByLabel("Name").fill("Grace Hopper");
    await page.getByLabel("Email").fill("grace@example.com");
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign up" }).click();

    // Scoped by its text: Next's route announcer also carries role="alert".
    await expect(
      page.getByRole("alert").filter({ hasText: "invite" }),
    ).toBeVisible();
    await expect(page).toHaveURL("/sign-up");
  });

  test("sign-out then sign-in works", async ({ page }) => {
    await page.goto("/sign-in");
    await page.getByLabel("Email").fill(admin.email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();

    await expect(page).toHaveURL("/");
    await expect(
      page.getByRole("heading", { name: "Lovelace Household" }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL("/sign-in");

    await page.getByLabel("Email").fill(admin.email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();

    await expect(page).toHaveURL("/");
    await expect(
      page.getByRole("heading", { name: "Lovelace Household" }),
    ).toBeVisible();

    // Every later spec reuses this session instead of signing in again.
    await page.context().storageState({ path: ADMIN_STATE });
  });
});
