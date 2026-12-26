import { expect, test } from "@playwright/test";

// household.spec.ts signs the Admin up and creates "Lovelace Household".
// `workers: 1` in playwright.config.ts guarantees that file runs before
// this one, and alphabetic file order runs this one before invite.spec.ts.
const admin = { email: "ada@example.com" };
const password = "correct horse battery staple";

test.describe.serial("Claim invites", () => {
  test("Admin adds a Member, sends a Claim invite, and the invitee signs up and appears as that Member", async ({
    page,
  }) => {
    await page.goto("/sign-in");
    await page.getByLabel("Email").fill(admin.email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL("/");

    await page.getByRole("link", { name: "Members" }).click();
    await page.getByLabel("Name").fill("Alex");
    await page.getByRole("button", { name: "Add Member" }).click();
    await expect(page.getByText("Alex", { exact: true })).toBeVisible();

    await page.getByLabel("Member to Claim").selectOption({ label: "Alex" });
    await page.getByLabel("Role").selectOption("helper");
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
    await page.getByLabel("Name").fill("Alex Hopper");
    await page.getByLabel("Email").fill("alex@example.com");
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign up" }).click();

    await expect(page).toHaveURL("/");
    await expect(
      page.getByRole("heading", { name: "Lovelace Household" }),
    ).toBeVisible();

    await page.getByRole("link", { name: "Members" }).click();
    await expect(page.getByText("Alex", { exact: true })).toBeVisible();
    await expect(page.getByText("Alex Hopper")).toHaveCount(0);
    await expect(page.getByText("Helper")).toBeVisible();
  });
});
