import { expect, test } from "@playwright/test";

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

    await expect(page.getByRole("alert")).toContainText("invite");
    await expect(page).toHaveURL("/sign-up");
  });

  test("sign-out then sign-in works", async ({ page }) => {
    await page.goto("/sign-in");
    await page.getByLabel("Email").fill(admin.email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign in" }).click();

    await expect(page).toHaveURL("/");
    await expect(
      page.getByRole("heading", { name: "Lovelace Household" }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL("/sign-in");

    await page.getByLabel("Email").fill(admin.email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign in" }).click();

    await expect(page).toHaveURL("/");
    await expect(
      page.getByRole("heading", { name: "Lovelace Household" }),
    ).toBeVisible();
  });
});
