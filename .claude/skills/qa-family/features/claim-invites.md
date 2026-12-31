# Claim invites

A Claim hands an existing Member, one an adult created without a login, over to
a real User. The Member keeps its name, color and history, and gains a login.

## Sub-features

- An Admin picks `Member to Claim` when creating an invite. The select only
  lists Members with no User.
- The invitee signs up from the link and lands on that Member rather than a new
  one, so the Household does not end up with two rows for the same person.
- The Member keeps its display name. The name the User signed up with does not
  overwrite it.
- Claiming a Member that was archived, or that already has a User, is refused.
  `packages/api/src/router/invite.test.ts` covers both.

## How to get to it (user POV)

An Admin adds a Member with just a name, then invites someone and chooses that
Member under `Member to Claim`. The invitee opens the link, signs up, and shows
up in the Members list as that Member with the invited role.

## Driving it

`../journeys/claim-invite.qa.spec.ts` drives this, and passed five runs in
five on commit d226997. The QA Journey:

1. Sign up as the first User, create the Household.
2. `Members`, fill `Name` (`exact: true`) with `Alex`, click `Add Member`.
   Expect `Alex` in the list, scoped with
   `page.getByRole("list").getByText("Alex", { exact: true })`.
3. Select `Alex` under `Member to Claim`, set `Role` (`exact: true`) to
   `helper`, click `Create invite`, read `Invite link`.
4. Go to `/`, click `Sign out`, open the invite link. Expect `Join <household>`.
5. Click the `Sign up` link, sign up as `Alex Hopper`.
6. Expect `/`, then `Members`: `Alex` is listed with `Helper`, and
   `Alex Hopper` appears nowhere.
7. Proof in the rows:

   ```
   display_name | role   | claimed | email
   Ada Lovelace | admin  | t       | ada@example.com
   Alex         | helper | t       | alex@example.com

   role   | is_claim | used
   helper | t        | t
   ```

   One Member per person, the Claimed Member carrying the new User, and the
   invite consumed.

## Gotchas

- `Alex` is in the list and again as an `<option>` of `Member to Claim`, so an
  unscoped `getByText("Alex", { exact: true })` resolves to two elements.
- `Member to Claim` is only rendered when at least one Member has no User. Add
  the Member before looking for the select.
- After the Claim, the invitee is a Helper, so the Members page shows no
  `Add Member` button and no invite panel. Assert on what a Helper sees, not on
  the Admin's controls.
- Three full page loads happen in this QA Journey: `/sign-up`, the invite link,
  and `/sign-up?token=` from the link on the invite page. Each needs the
  hydration guard from `../SKILL.md`, or the form submits as a plain GET and the
  URL never changes.
- The repo's own `apps/e2e/tests/invite-claim.spec.ts` covers this flow on the
  Compose stack. It gives the invitee its own browser context with an empty
  storage state, because a context from Playwright's `browser` fixture
  otherwise inherits `test.use` and arrives as the Admin.
