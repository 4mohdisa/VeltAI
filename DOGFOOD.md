# Dogfood: run Lume locally

Local only. Use Node 22 and Clerk development keys. Migrations and deploys to a
hosted database or server are Isa's steps and are not part of this.

## 1. Local Postgres

Start Postgres on this machine, with `psql` installed and a role that may create
databases. From the repo root, build and seed the test database:

```sh
export LUME_TEST_DATABASE_URL='postgres://localhost:5432/lume_test_local?sslmode=disable'
npm run db:reset
```

**This erases everything in `lume_test_local`**, then applies every migration and
adds the seed users. It refuses a host that is not local and a database whose
name does not start with `lume_test` or `lume_local`.

## 2. Backend

Copy `backend/.env.example` to `backend/.env` (git ignored) and fill in what you
need. Names only:

- Required: `DATABASE_URL` (the local database), `CLERK_SECRET_KEY` (development).
- For AI and scans: `GEMINI_API_KEY`, `LUME_GEMINI_SCAN_MODEL`.
- For USDA food search: `USDA_API_KEY`.
- Every other name in the file can stay empty.

```sh
cd backend && DATABASE_URL="$LUME_TEST_DATABASE_URL" go run ./cmd/server
```

It listens on port 8080. Check `http://localhost:8080/health`.

When testing against a shared backend, deploy that backend before the app:
analytics rejects a whole batch that holds an event name the server does not
know.

## 3. App on the simulator

Copy `.env.example` to `.env` and set `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY`
(development). With `EXPO_PUBLIC_API_URL` empty the app uses
`http://localhost:8080`.

```sh
npm install
npm run ios
```

Simulator purchases need the StoreKit file: see `storekit/README.md`.

## 4. Seeded users

`npm run db:reset` adds twelve users: new, active, heavy, lapsed, streaks and one
for each subscription state. The list is in `backend/tools/seed/README.md`.

**The app cannot sign in as a seed user**: they have no Clerk account. Use them
through the database and the backend tests. To see data in the app, sign in with
your own development account and add a few rows to it:

```sh
psql "$LUME_TEST_DATABASE_URL" \
  -v user_id="'<your Clerk development user id>'" \
  -v user_email="'${E2E_EMAIL:-local-test@example.invalid}'" \
  -f backend/scripts/seed_local.sql
```

This adds food and gym rows but no subscription, so the app still opens the
paywall until the account has a trial or plan.
