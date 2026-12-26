# Family

A household organizer that families run on their own server or on our
hosted service. People in a Household share a calendar, lists and chores.
See [`GLOSSARY.md`](GLOSSARY.md) for the terms this app uses.

## Self-hosting

### Quick start

You need [Docker Compose](https://docs.docker.com/compose/install/).

```sh
git clone https://github.com/robskidmore/family.git
cd family
cp .env.example .env
```

Open `.env` and set `BETTER_AUTH_SECRET` to a random value (`openssl rand
-base64 32` works). Everything else has a working default — see
[Configuration](#configuration) below.

Then pull the published image and start the app, the worker and Postgres:

```sh
docker compose pull
docker compose up -d
```

Visit `http://localhost:3000` and sign up. The first person to sign up
becomes Admin of a new Household. Sign-up then closes by default
(`SIGNUP_MODE=invite`): the Admin invites everyone else from Household
settings. Set `SIGNUP_MODE=open` in `.env` before first boot if you'd rather
let anyone sign up, e.g. to host a few families on one instance.

### Upgrading

`docker compose pull` re-pulls the `latest` tag, which always points at the
newest release. Pulling and recreating the containers is the whole upgrade:
the `web` service applies any new database migrations on startup, before
serving traffic.

```sh
docker compose pull
docker compose up -d
```

To pin a specific version instead of floating on `latest`, change the
`image:` line in `docker-compose.yml` to a tag such as
`ghcr.io/robskidmore/family:v1.4.0`, then run the same two commands.

### Configuration

`.env.example` lists every variable the app reads, each with a one-line
comment. A few worth knowing about up front:

- `DATABASE_URL`: the Postgres connection string. Compose's own `postgres`
  service already matches the default, so you only need to change this if
  you point at a database outside Compose.
- `BETTER_AUTH_SECRET`: signs sessions. Generate your own; don't run past
  local testing with the example value.
- `BETTER_AUTH_URL`: the URL people reach this instance on, `http://localhost:3000`
  by default. Sign-in and sign-up are refused from any other origin, so set this
  to your own domain before you put the app behind one.
- `SIGNUP_MODE`: `invite` (default) closes sign-up after the first User;
  `open` lets anyone sign up.
- `AUTH_RATE_LIMIT`: `on` by default, which limits sign-in and sign-up attempts
  per IP. Set it to `off` behind a reverse proxy that doesn't pass the caller's
  IP on, where the whole Household shares one bucket.
- `SMTP_*`: optional. Leave unset to run with no mail server — invites are
  copy-link only, and a locked-out User asks a Household Admin to reset
  their password instead. Set these to turn on email invites, password
  reset by email, and magic-link sign-in.

### Backup and restore

Postgres's data lives in the `postgres-data` volume Compose creates. Back it
up with `pg_dump`, run inside the `postgres` container:

```sh
docker compose exec -T postgres pg_dump -U family family > backup.sql
```

To restore, start a `postgres` service with an empty volume (don't start
`web` yet, so nothing applies migrations before the dump is loaded), then
load the dump:

```sh
docker compose up -d postgres
docker compose exec -T postgres psql -U family family < backup.sql
docker compose up -d
```

## Local development

You need Node and pnpm matching the versions in [`.tool-versions`](.tool-versions)
and `packageManager` in [`package.json`](package.json); `corepack enable`
gets you the right pnpm.

```sh
git clone https://github.com/robskidmore/family.git
cd family
corepack enable
pnpm install
cp .env.example .env
```

Start Postgres with Compose, then apply migrations:

```sh
docker compose up -d postgres
pnpm db:migrate
```

Start the app:

```sh
pnpm dev
```

The web app runs at `http://localhost:3000`, against the Postgres started
above.

Other root scripts: `pnpm typecheck`, `pnpm lint`, `pnpm test` (unit tests,
run once against an in-memory Postgres, no services needed), and `pnpm
test:e2e` (Playwright against a real Compose stack — builds the image and
needs Docker).

## License

AGPL-3.0-only. See [`LICENSE`](LICENSE).
