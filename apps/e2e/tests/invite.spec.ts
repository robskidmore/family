import { expect, test } from "@playwright/test";

// household.spec.ts signs the Admin up and creates "Lovelace Household".
// `workers: 1` in playwright.config.ts guarantees that file runs before
// this one, and alphabetic file order runs this one before passkey.spec.ts.
const admin = { email: "ada@example.com" };
const password = "correct horse battery staple";

test.describe.serial("invites", () => {
  test("Admin creates an invite, a new User signs up from the link and lands in the Household as an Adult", async ({
    page,
  }) => {
    await page.goto("/sign-in");
    await page.getByLabel("Email").fill(admin.email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL("/");

    await page.getByRole("link", { name: "Members" }).click();
    await page.getByLabel("Role").selectOption("adult");
    await page.getByRole("button", { name: "Create invite" }).click();

    const inviteLinkInput = page.getByLabel("Invite link");
    await expect(inviteLinkInput).toBeVisible();
    const inviteLink = await inviteLinkInput.inputValue();
    expect(inviteLink).toContain("/invite/");

    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL("/sign-in");

    await page.goto(inviteLink);
    await expect(
      page.getByRole("heading", { name: "Join Lovelace Household" }),
    ).toBeVisible();

    await page.getByRole("link", { name: "Sign up" }).click();
    await page.getByLabel("Name").fill("Grace Hopper");
    await page.getByLabel("Email").fill("grace@example.com");
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign up" }).click();

    await expect(page).toHaveURL("/");
    await expect(
      page.getByRole("heading", { name: "Lovelace Household" }),
    ).toBeVisible();

    await page.getByRole("link", { name: "Members" }).click();
    await expect(page.getByText("Grace Hopper")).toBeVisible();
    await expect(page.getByRole("button", { name: "Add Member" })).toHaveCount(
      0,
    );
  });
});
