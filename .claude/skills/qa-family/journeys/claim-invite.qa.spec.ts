import { expect, test } from "@playwright/test";

const password = "correct horse battery staple";
const shot = (name: string) => `${process.env.QA_EVIDENCE_DIR}/${name}.png`;

/**
 * A click on a form React has not hydrated yet submits it as a plain GET, which
 * leaves the page where it was. React marks each node it owns with a
 * `__reactFiber$<hash>` property, so that is the signal the page is live.
 */
async function hydrated(page: import("@playwright/test").Page) {
  await page.waitForFunction(() => {
    const node = document.querySelector("form") ?? document.body;
    return Object.keys(node).some((key) => key.startsWith("__reactFiber$"));
  });
}

test("an Admin Claims a Member for a new User", async ({ page }) => {
  await page.goto("/sign-up");
  await hydrated(page);
  await page.getByLabel("Name").fill("Ada Lovelace");
  await page.getByLabel("Email").fill("ada@example.com");
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign up" }).click();

  await expect(page).toHaveURL("/setup");
  await page.getByLabel("Household name").fill("Lovelace Household");
  await page.getByRole("button", { name: "Create Household" }).click();
  await expect(page).toHaveURL("/");
  await page.screenshot({ path: shot("01-household-created") });

  await page.getByRole("link", { name: "Members" }).click();
  await page.getByLabel("Name", { exact: true }).fill("Alex");
  await page.getByRole("button", { name: "Add Member" }).click();
  await expect(
    page.getByRole("list").getByText("Alex", { exact: true }),
  ).toBeVisible();

  await page.getByLabel("Member to Claim").selectOption({ label: "Alex" });
  await page.getByLabel("Role", { exact: true }).selectOption("helper");
  await page.getByRole("button", { name: "Create invite" }).click();
  const inviteLink = await page.getByLabel("Invite link").inputValue();
  expect(inviteLink).toContain("/invite/");
  await page.screenshot({ path: shot("02-claim-invite-created") });

  // Sign out lives on the home page, not on /members.
  await page.goto("/");
  await hydrated(page);
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/sign-in");

  await page.goto(inviteLink);
  await hydrated(page);
  await expect(
    page.getByRole("heading", { name: "Join Lovelace Household" }),
  ).toBeVisible();
  await page.screenshot({ path: shot("03-invite-landing") });

  await page.getByRole("link", { name: "Sign up" }).click();
  await hydrated(page);
  await page.getByLabel("Name").fill("Alex Hopper");
  await page.getByLabel("Email").fill("alex@example.com");
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign up" }).click();
  await expect(page).toHaveURL("/");

  await page.getByRole("link", { name: "Members" }).click();
  await expect(
    page.getByRole("list").getByText("Alex", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Alex Hopper")).toHaveCount(0);
  await expect(page.getByText("Helper")).toBeVisible();
  await page.screenshot({ path: shot("04-member-claimed") });
});
