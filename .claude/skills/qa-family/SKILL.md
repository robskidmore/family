---
name: qa-family
description: "Drive Family's web app for real: launch a throwaway instance on its own port and Postgres, run a QA Journey with Playwright, and capture screenshots plus database proof."
---

# qa-family

Family is one Next.js app (`apps/web`) in a pnpm workspace, backed by Postgres.
A User signs in, belongs to a Household, and manages Members, invites and their
own passkeys. Everything a User touches is in the browser, so a QA Journey here
means driving pages with Playwright and then checking the rows those pages wrote.

Two ways to run the app:

- **Dev server on its own port, against a throwaway Postgres container.** A few
  seconds to start, isolated from anything else on the machine. This is the
  default, and the helpers below do it.
- **The full Compose stack** (`pnpm test:e2e`), which builds the production
  image and runs `web`, `worker`, `realtime` and `postgres` together. Minutes,
  and it takes over ports 3000 and 5432. It is also broken at HEAD, see
  [What is broken right now](#what-is-broken-right-now). Reach for it only for
  a QA Journey that needs the worker, the realtime service, or the production
  build.

`features/` maps the user-facing features and names the QA Journey for each.

## Launch

1. Make a detached worktree at the commit under test with the
   `atom-own-worktree` skill, step `qa`, and take its port. The main checkout
   stays free for sandcastle, which aborts on an untracked file. `next dev`
   writes `AGENTS.md` into the checkout it runs in, so this matters.
2. Install dependencies in the worktree: `pnpm install --frozen-lockfile`.
3. Start the instance:

   ```bash
   .claude/skills/qa-family/qa-up.sh ../family-qa-<slug> --reset
   ```

   It starts `family-qa-<port>` (Postgres 18 on port + 20000), writes the
   worktree's `.env` against it, applies migrations, starts `next dev` on the
   worktree's port, waits for `/api/health` to answer `{"status":"ok"}`, and
   warms the entry routes. `--reset` drops the schema first, so the QA Journey
   starts with no User, no Household and no invite.

   Run state lives in `<main checkout>/.qa/instances/<port>/`: `web.log`,
   `web.pid` and `migrate.log`.

Ready means health answers ok and migrations are applied. A port that accepts
connections proves neither.

Nothing may write inside the worktree while the dev server runs. `next dev`
traces from the monorepo root, so a log file growing in the checkout makes Fast
Refresh reload the page on every request: the first click then lands on a page
mid-reload, the form never submits, and every QA Journey fails with the URL
never changing. That is why the dev log sits outside the worktree.

A click on a form React has not hydrated yet submits it as a plain GET, so the
URL never changes and the QA Journey fails on its first assertion. Without a
guard the Claim QA Journey passed two runs in three. Wait for React to own the
page after every full page load, which means each `goto` and each click on a
plain `<a href>`, but not a client-side route change:

```ts
async function hydrated(page: Page) {
  await page.waitForFunction(() => {
    const node = document.querySelector("form") ?? document.body;
    return Object.keys(node).some((key) => key.startsWith("__reactFiber$"));
  });
}
```

React tags every node it owns with a `__reactFiber$<hash>` property, so this
waits on the real thing rather than a timer. With it, the same QA Journey passed
five runs in five. `qa-up.sh` also warms `/`, `/sign-up`, `/sign-in` and
`/forgot-password` so the dev server compiles them before the browser asks.

Every QA Journey starts from an empty database, because the first sign-up is
what creates the only Household and makes that User its Admin. To start over,
run `qa-up.sh <worktree> --reset` again. It takes about five seconds and does
not restart the dev server.

Two instances run side by side as long as each has its own worktree and port.
`qa-up.sh` derives both the app port and the Postgres port from
`.worktree-port`, so nothing collides. The Compose stack is the exception: its
ports are fixed, so only one of those runs at a time.

Options, passed as environment variables to `qa-up.sh`:

| Variable                              | Effect                                                                                                                                                                   |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `SIGNUP_MODE=open`                    | Anyone can sign up, each going through Household creation. Default is `invite`, which closes sign-up after the first User.                                               |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_FROM` | Turns on email invites, password reset by email and magic-link sign-in. Without them the app hides those paths. See `features/invites.md` for the throwaway mail server. |

## Doctor

```bash
.claude/skills/qa-family/qa-doctor.sh ../family-qa-<slug>
```

Prints the port, the worktree's commit and dirty-file count, whether the
Postgres container answers, applied migrations against migrations on disk, which
pid owns the port, the health response, whether `.env` points at this instance,
sign-up mode, whether SMTP is on, and whether Playwright's chromium is
installed. Exits non-zero when any line is bad. Run it first whenever a QA
Journey behaves oddly.

## Drive

`journeys/claim-invite.qa.spec.ts` is a QA Journey that has been driven
end to end against this app. Run it as the skill's own smoke check, and copy
its shape for a new one. Write a QA Journey as a Playwright spec, then:

```bash
.claude/skills/qa-family/qa-drive.sh ../family-qa-<slug> /path/to/journey.qa.spec.ts
```

The spec drives real pages. Selectors that hold in this app:

- Routes: `/`, `/sign-up`, `/sign-in`, `/setup`, `/members`,
  `/members/archived`, `/account`, `/invite/<token>`, `/forgot-password`,
  `/reset-password`.
- Form fields by label: `Name`, `Email`, `Password`, `Household name`,
  `Time zone`, `Role`, `Member to Claim`, `Email (optional)`, `Invite link`,
  `Passkey name`, `Color`.
- Buttons by name: `Sign up`, `Sign in`, `Sign out`, `Create Household`,
  `Add Member`, `Create invite`, `Copy link`, `Revoke`, `Edit`, `Save`,
  `Cancel`, `Archive`, `Restore`, `Reset password`, `Add passkey`, `Remove`,
  `Sign in with a passkey`, `Leave Household`.
- Navigation by link name: `Members`, `Account`, `Archived Members`,
  `Back home`, `Sign up`, `Sign in`, `Forgot password?`.
- The Household name is an `h1` on `/`, so
  `getByRole("heading", { name: "<household>" })` proves the User landed inside
  a Household.

Four selector traps in this UI. Playwright matches an accessible name as a
case-insensitive substring unless you pass `exact: true`, and every one of
these resolves to more than one element:

- `getByRole("button", { name: "Sign in" })` also matches
  `Sign in with a passkey`. Pass `exact: true`.
- `getByLabel("Name")` on `/members` also matches `Household name`, and
  `getByLabel("Role")` also matches each Member's `Role for <name>` select.
  Pass `exact: true` for the Add Member field and the invite role.
- A Member's name shows in the list and again as an `<option>` of
  `Member to Claim`. Scope to the list:
  `page.getByRole("list").getByText("Alex", { exact: true })`.
- `getByRole("alert")` also matches Next's route announcer,
  `#__next-route-announcer__`. Assert on the message text instead, for example
  `getByText("This instance needs an invite")`.

Sign out lives on the home page only. From `/members` or `/account`, go to `/`
first, or click `Back home` from `/account`.

Passkeys need a virtual authenticator over CDP. `apps/e2e/tests/passkey.spec.ts`
has the setup to copy.

## Evidence

`qa-drive.sh` writes to `<main checkout>/.qa/<timestamp>-<spec>/`:
`run.log`, `report/` (the Playwright HTML report), `artifacts/` (screenshots,
video and trace for a failure) and any screenshot the spec saved to
`process.env.QA_EVIDENCE_DIR`.

What counts as proof:

- Drive the path a User drives. Signing up through `/sign-up` is proof. Writing
  a row with `psql` and then loading the page is not.
- Capture the action as well as the end state. Screenshot each step the QA
  Journey claims, not only the last screen.
- Check the rows next to the screen. The UI can show a claimed Member while the
  invite stayed open. Read the database directly:

  ```bash
  docker exec family-qa-<port> psql -U family -d family -P pager=off \
    -c 'select display_name, role, user_id is not null as claimed from member;' \
    -c 'select role, claim_member_id is not null as is_claim, used_at is not null as used from invite;'
  ```

- Mock nothing inside the app. SMTP is the one external system, and the app
  already treats it as optional, so either point it at a throwaway mail server
  or run the QA Journey that covers the no-SMTP path.

## Cleanup

```bash
.claude/skills/qa-family/qa-down.sh ../family-qa-<slug>
git worktree remove ../family-qa-<slug>
```

`qa-down.sh` kills the dev server by the pid it recorded, kills whatever still
holds the port, and removes that instance's Postgres container. It never kills
by process name, and it never touches `.qa/`, so the evidence outlives the run.

A QA run leaves four pieces of scratch in the worktree, and
`git worktree remove` refuses while they are there. Delete them, then remove the
worktree without `--force`:

```bash
rm -rf <worktree>/.env <worktree>/apps/web/AGENTS.md \
  <worktree>/apps/e2e/tests-qa <worktree>/apps/e2e/qa.playwright.config.ts
git worktree remove <worktree>
```

`.env` is written by `qa-up.sh`, `AGENTS.md` by `next dev`, and the two under
`apps/e2e` by `qa-drive.sh`.

If a QA Journey used the Compose stack, tear it down too:
`docker compose -p <worktree-dir-name> down --volumes --remove-orphans`.

## Helpers

| Script                             | What it does                                                     |
| ---------------------------------- | ---------------------------------------------------------------- |
| `qa-up.sh <worktree> [--reset]`    | Postgres container, `.env`, migrations, dev server, health wait. |
| `qa-doctor.sh <worktree>`          | Read-only check of a running instance.                           |
| `qa-drive.sh <worktree> <spec...>` | Runs specs against the live instance, writes evidence.           |
| `qa-down.sh <worktree>`            | Stops the dev server and removes the container.                  |
| `journeys/*.qa.spec.ts`            | QA Journeys already proven against this app.                     |

## What is broken right now

Checked on commit d226997, 2026-12-26.

1. **The Compose stack cannot start.** `docker-compose.yml` mounts
   `postgres-data` at `/var/lib/postgresql/data`, which `postgres:18-alpine`
   refuses: from 18 the image keeps its data in `/var/lib/postgresql/18/docker`
   and rejects a mount at the old path, even with an empty volume. The
   container restarts in a loop with "there appears to be PostgreSQL data in
   /var/lib/postgresql/data (unused mount/volume)", so `docker compose up -d`,
   the README quick start, and `pnpm test:e2e` all fail. Mounting
   `postgres-data:/var/lib/postgresql` instead starts cleanly.
2. **Four of the five e2e spec files fail against a real instance.** Every spec
   that signs in trips the ambiguous `Sign in` button, `invite.spec.ts` and
   `invite-claim.spec.ts` click `Sign out` on `/members` where no such button
   exists, `invite-claim.spec.ts` also trips the ambiguous `Name` label and
   `Alex` text, and `household.spec.ts` trips `getByRole("alert")`. Only
   `household.spec.ts`'s first test passes. CI has never run on this repo, and
   finding 1 means the suite never reached the browser, so these went unseen.
