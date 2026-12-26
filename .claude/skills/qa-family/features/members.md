# Members and Household settings

Everything an Admin manages from `/members`, plus what a User does to their own
account.

## Sub-features

- Add a Member with a name only, no login. This is how young kids are added.
- Edit a Member's name and color inline.
- Change a Member's role between Admin, Adult and Helper.
- Archive a Member, and restore it from `/members/archived`. Archiving sets
  `archived_at` instead of deleting, so past records keep the name.
- Reset a Member's password as an Admin, which prints a temporary password.
- Household settings: name and time zone.
- Leave the Household from `/account`, refused for a Helper and for the last
  unarchived Admin.
- <a id="passkeys-on-account"></a>Passkeys on `/account`: add one with
  `Passkey name` and `Add passkey`, remove it with `Remove`. Empty state reads
  `No passkeys yet.`

## How to get to it (user POV)

`Members` from the home page. Each row shows a color dot, the Member's name and
their role, with `Edit`, `Reset password` and `Archive` for an Admin.
`Archived Members` links to the archive. `Account` from the home page shows the
signed-in User's email, their passkeys, and `Leave Household` when they are
allowed to leave.

## Driving it

Drive each sub-feature from an instance that already has an Admin:

- Add: fill `Name` (`exact: true`), click `Add Member`, expect the name in the
  list.
- Edit: click `Edit` on the row, change the `Name` field, click `Save`, expect
  the new name.
- Role: pick a role in `Role for <name>`, then reload and expect it to stick.
- Archive and restore: click `Archive`, expect the row gone from `/members`,
  open `Archived Members`, click `Restore`, expect the row back.
- Reset password: click `Reset password` on a Member who has a User, read the
  value after `New password:`, sign out, and sign in with it.
- Household settings: change `Household name`, click `Save`, expect the heading
  on `/` to follow.
- Leave: as an Adult, `/account`, `Leave Household`. As the only Admin, expect
  the refusal.

Row-level proof for archiving:

```bash
docker exec family-qa-<port> psql -U family -d family -P pager=off \
  -c 'select display_name, role, archived_at is not null as archived from member;'
```

## Gotchas

- On `/members`, `getByLabel("Name")` matches both the Add Member field and
  `Household name`, and the inline edit form adds a third `Name` input while it
  is open. Pass `exact: true`, and close the edit form before adding a Member.
- Access rules live in the tRPC procedures, so hiding a button is never the
  whole check. A QA Journey that proves an Adult cannot manage Members should
  also call the procedure, for example by driving the UI as that Adult and
  expecting the error message, not only by noting the button is missing.
- `Remove` on `/account` belongs to a passkey row. There is no other `Remove`
  on that page, but there is a `Restore` on `/members/archived`, so keep the
  page in mind when a name looks generic.
- A Helper cannot leave a Household, so `Leave Household` is absent for them by
  design.
