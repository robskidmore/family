import { expect, test } from "@playwright/test";

import { ADMIN_STATE } from "./admin-state";

// household.spec.ts signs the Admin up, creates "Lovelace Household" and saves
// that session. `workers: 1` in playwright.config.ts guarantees that file runs
// first, and alphabetic file order runs this one before passkey.spec.ts.
const password = "correct horse battery staple";

test.use({ storageState: ADMIN_STATE });

test.describe.serial("invites", () => {
  test("Admin creates an invite, a new User signs up from the link and lands in the Household as an Adult", async ({
    page,
    browser,
  }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Members" }).click();
    await page.getByLabel("Role", { exact: true }).selectOption("adult");
    await page.getByRole("button", { name: "Create invite" }).click();

    const inviteLinkInput = page.getByLabel("Invite link");
    await expect(inviteLinkInput).toBeVisible();
    const inviteLink = await inviteLinkInput.inputValue();
    expect(inviteLink).toContain("/invite/");

    // The invitee is a different person, so a different browser. Signing the
    // Admin out here instead would end the session every later spec reuses.
    // The empty storage state matters: a context from the `browser` fixture
    // inherits `test.use`, so it would otherwise arrive as the Admin and see
    // the Join button instead of the sign-up link.
    const inviteeContext = await browser.newContext({
      baseURL: new URL(inviteLink).origin,
      storageState: { cookies: [], origins: [] },
    });
    const invitee = await inviteeContext.newPage();

    await invitee.goto(inviteLink);
    await expect(
      invitee.getByRole("heading", { name: "Join Lovelace Household" }),
    ).toBeVisible();

    await invitee.getByRole("link", { name: "Sign up" }).click();
    await invitee.getByLabel("Name").fill("Grace Hopper");
    await invitee.getByLabel("Email").fill("grace@example.com");
    await invitee.getByLabel("Password").fill(password);
    await invitee.getByRole("button", { name: "Sign up" }).click();

    await expect(invitee).toHaveURL("/");
    await expect(
      invitee.getByRole("heading", { name: "Lovelace Household" }),
    ).toBeVisible();

    await invitee.getByRole("link", { name: "Members" }).click();
    await expect(invitee.getByText("Grace Hopper")).toBeVisible();
    await expect(
      invitee.getByRole("button", { name: "Add Member" }),
    ).toHaveCount(0);

    await inviteeContext.close();
  });
});
