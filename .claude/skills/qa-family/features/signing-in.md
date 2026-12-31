# Signing in

Every way an existing User gets a session.

## Sub-features

- Email and password on `/sign-in`.
- Passkey, with `Sign in with a passkey`. See
  [passkeys](members.md#passkeys-on-account) for managing them on `/account`.
- Magic link, `Email me a sign-in link`. Only rendered when SMTP is set.
- Forgot password on `/forgot-password`, which emails a link to
  `/reset-password`. Only useful when SMTP is set.
- An Admin issues a temporary password from `/members`, which is the recovery
  path on an instance with no SMTP.
- Signing out, from the home page.

## How to get to it (user POV)

`/sign-in` takes Email and Password, and offers `Forgot password?` and
`Sign in with a passkey` below. With SMTP on, it also offers
`Email me a sign-in link`. A signed-in User signs out from the home page.

## Driving it

Password and sign-out, on an instance that already has the Admin from
[sign-up-and-household-setup.md](sign-up-and-household-setup.md):

1. `/sign-in`, fill Email and Password, click `Sign in` with `exact: true`.
2. Expect `/` and the Household heading.
3. Click `Sign out`. Expect `/sign-in`.

Passkeys need a CDP virtual authenticator. Copy `addVirtualAuthenticator` from
`apps/e2e/tests/passkey.spec.ts`: a `ctap2` internal authenticator with
`hasResidentKey`, `isUserVerified` and `automaticPresenceSimulation`, so no
browser prompt blocks the run.

The email paths need a mail server. **This is the only QA Journey here with an
external dependency.** The substitute is a throwaway MailHog container, which
costs nothing and lives only for the run:

```bash
docker run -d --name family-qa-mail -p 1025:1025 -p 8025:8025 mailhog/mailhog
SMTP_HOST=host.docker.internal SMTP_PORT=1025 \
  .claude/skills/qa-family/qa-up.sh ../family-qa-<slug>
```

The dev server runs on the host, so `SMTP_HOST=localhost` is right for it;
`host.docker.internal` is only needed when the app runs in a container. Read
what was sent from MailHog's API, `curl -s localhost:8025/api/v2/messages`, and
pull the link out of the body. Remove the container with
`docker rm -f family-qa-mail` in cleanup.

The Admin-issued temporary password needs no mail server: `Reset password` on a
Member row prints `New password: <value>` on the page, and signing in with it
proves the path.

## Gotchas

- `getByRole("button", { name: "Sign in" })` matches
  `Sign in with a passkey` too. Always pass `exact: true`.
- Sign out is only on `/`. From `/members` or `/account` navigate home first.
- A passkey is bound to the origin, so a run on port 3021 cannot use a passkey
  registered on 3020. Register and use it inside one QA Journey.
- `Email me a sign-in link` stays disabled until the Email field has a value.
