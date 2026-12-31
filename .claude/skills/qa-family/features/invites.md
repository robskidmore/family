# Invites

How anyone but the first User gets into a Household.

## Sub-features

- An Admin or an Adult creates an invite for a role: Admin, Adult or Helper.
- The invite comes back as a link, and is emailed as well when SMTP is on and
  the Admin fills in `Email (optional)`.
- Pending invites list on `/members`, each revocable, each showing `Pending` or
  `Expired`.
- The invitee opens `/invite/<token>`, sees `Join <household>`, and either signs
  up or signs in from there.
- An invite is single use. A used, revoked or expired token shows
  `Invite link not valid`.

## How to get to it (user POV)

An Admin opens `Members` from the home page and uses the `Invite someone`
section. The invite link appears in a read-only `Invite link` field with a
`Copy link` button. The invitee opens that link and joins.

## Driving it

1. Sign in as the Admin, open `Members`.
2. Set `Role` (`exact: true`) to `adult`, click `Create invite`.
3. Read the link with `page.getByLabel("Invite link").inputValue()`. Expect it
   to contain `/invite/`.
4. Go to `/`, click `Sign out`.
5. Open the link. Expect the heading `Join <household>`.
6. Click the `Sign up` link, fill Name, Email, Password, click `Sign up`.
7. Expect `/` and the Household heading, then `Members` listing the new person.
   A non-Admin sees no `Add Member` button.
8. Proof in the rows: the `invite` row has `used_at` set, and a new `member`
   row carries the invited role and a `user_id`.

Revoking: create a second invite, click `Revoke` on it, then open its link and
expect `Invite link not valid`.

Email delivery needs the mail server in [signing-in.md](signing-in.md).
Without SMTP the `Email (optional)` field is not rendered at all, which is
itself worth asserting on a no-SMTP instance.

## Gotchas

- `getByLabel("Role")` without `exact: true` also matches every Member's
  `Role for <name>` select on the same page.
- The pending list shows the role and state, never the token. Read the token
  from the `Invite link` field at creation time, because it is hashed in the
  database and cannot be read back.
- Invites expire. The default window is set in `packages/api/src/router/invite.ts`.
  To drive the expiry path, update `expires_at` with `psql`, which is legitimate
  here: it is time travel, not a shortcut around the UI.
