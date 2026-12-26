import type { Page } from "@playwright/test";
import { expect, test } from "@playwright/test";

// household.spec.ts signs this User up, and SIGNUP_MODE=invite means there
// is no other way to get a second session to test with. `workers: 1` in
// playwright.config.ts guarantees that file runs before this one.
const admin = { email: "ada@example.com" };
const password = "correct horse battery staple";

/** A resident-key authenticator CDP auto-approves, so no UI prompt blocks the test. */
async function addVirtualAuthenticator(page: Page) {
  const client = await page.context().newCDPSession(page);
  await client.send("WebAuthn.enable");
  await client.send("WebAuthn.addVirtualAuthenticator", {
    options: {
      protocol: "ctap2",
      transport: "internal",
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified: true,
      automaticPresenceSimulation: true,
    },
  });
}

test.describe.serial("passkeys", () => {
  test("a User adds a passkey, signs in with it, then removes it", async ({
    page,
  }) => {
    await addVirtualAuthenticator(page);

    await page.goto("/sign-in");
    await page.getByLabel("Email").fill(admin.email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL("/");

    await page.getByRole("link", { name: "Account" }).click();
    await page.getByLabel("Passkey name").fill("Test device");
    await page.getByRole("button", { name: "Add passkey" }).click();
    await expect(page.getByText("Test device")).toBeVisible();

    await page.getByRole("link", { name: "Back home" }).click();
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL("/sign-in");

    await page.getByRole("button", { name: "Sign in with a passkey" }).click();
    await expect(page).toHaveURL("/");
    await expect(
      page.getByRole("heading", { name: "Lovelace Household" }),
    ).toBeVisible();

    await page.getByRole("link", { name: "Account" }).click();
    await page.getByRole("button", { name: "Remove" }).click();
    await expect(page.getByText("No passkeys yet.")).toBeVisible();
  });
});
