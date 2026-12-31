/**
 * Next's dev indicator renders in a `<nextjs-portal>` custom element and shows
 * up bottom-left in every dev-server shot. Hide it so judges score the app.
 *
 * Wire it into a screen in `climb.json`:
 *   { "id": "members", "setup": ".ux-climb/hide-dev-chrome.mjs", ... }
 *
 * @param {import("@playwright/test").Page} page
 */
export default async function hideDevChrome(page) {
  await page.addStyleTag({
    content: "nextjs-portal { display: none !important; }",
  });
}
