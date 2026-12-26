# Sign-up and Household setup

The front door. The first person to sign up becomes Admin of a new Household,
and on an `invite` instance that closes sign-up for everyone else.

## Sub-features

- First sign-up creates a User, then `/setup` creates the Household and makes
  that User its Admin.
- A second sign-up with no invite token is refused while `SIGNUP_MODE=invite`.
- `SIGNUP_MODE=open` lets anyone sign up, each going through `/setup` and
  getting their own Household.
- A User in more than one Household picks the active one with the Household
  switcher on `/`, which writes the `active_household` cookie.

## How to get to it (user POV)

Open the app with no session. `/` offers `Sign up` and `Sign in`. Signing up
asks for Name, Email and Password, then lands on `/setup`, which asks for a
Household name and a time zone. Creating it lands on `/` with the Household
name as the page heading.

## Driving it

```bash
.claude/skills/qa-family/qa-up.sh ../family-qa-<slug> --reset
.claude/skills/qa-family/qa-drive.sh ../family-qa-<slug> <spec>
```

The QA Journey:

1. `/sign-up`, fill Name, Email, Password, click `Sign up`.
2. Expect `/setup`. Fill `Household name`, click `Create Household`.
3. Expect `/`, with the Household name as an `h1`.
4. `/sign-up` again as a second person. Expect the message
   `This instance needs an invite to sign up.` and no navigation.
5. Proof in the rows: one `household`, one `member` with role `admin` and a
   `user_id`, one `user`.

For the open-sign-up variant, relaunch with `SIGNUP_MODE=open qa-up.sh
<worktree> --reset` and expect the second sign-up to reach `/setup`.

## Gotchas

- The Household heading comes from the active Household cookie, which `/setup`
  sets through a client action. A spec that asserts the heading right after a
  `router.push` needs Playwright's auto-waiting, which `toHaveURL` plus
  `getByRole("heading")` already gives.
- Step 4 asserts the message text, not `getByRole("alert")`: Next's route
  announcer carries that role too.
- `Sign up` is both a link and a submit button in parts of this flow. On
  `/invite/<token>` it is a link, on `/sign-up` it is the submit button.
