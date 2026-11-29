# Seed data (local only)

Fills a local Lume database with twelve fake users for testing. Never point it at a hosted database.

## Run

From `backend/`, with the local dev database up (`docker compose -f docker-compose.dev.yml up db`):

```sh
export DATABASE_URL=postgres://lume:lume-local-dev-only@127.0.0.1:55432/lume

go run ./tools/seed          # seed: removes existing seed users, then adds all twelve
go run ./tools/seed load     # seed, plus the 50 load test users
go run ./tools/seed reset    # reset: removes seed users only
```

Each of these runs in one transaction, so a failure changes nothing. Seeding again replaces the seed users with fresh data dated from today.

## Reset the whole database

From the repo root:

```sh
LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable npm run db:reset
```

This runs `go run ./tools/seed resetdb`: it drops and recreates that database (closing open connections to it), applies the Supabase shims and every migration through `deploy/migrate.sh`, fills the exercise library, then seeds. **Everything in the database is lost**, including AFCD foods, which must be imported again. It is not one transaction. It needs `psql` and a role that may create databases.

It refuses any database whose name does not start with `lume_test` or `lume_local`, as well as every host the rule below refuses, before connecting.

## Local-only rule

The command exits with an error, before connecting, unless `DATABASE_URL` is a `postgres://` URL whose hosts are all `localhost` or `127.0.0.1`. It also refuses any URL containing `supabase.co`, a `?host=` override pointing elsewhere, and a multi-host URL with a remote host.

Reset deletes a profile only if its id starts with `seed_` **and** its email ends in `@example.test`. The user's other rows go with it through the `ON DELETE CASCADE` foreign keys on `profiles`. Other users are never touched.

## Seed users

All values are fake. Only the `seed_sub_` and load test users have subscription data.

| Clerk id | Email | What it covers |
|---|---|---|
| `seed_new` | new@example.test | Brand new: profile only, no onboarding, no data |
| `seed_active` | active@example.test | 21 days of food, gym Mon/Wed/Fri, goals, weights |
| `seed_heavy` | heavy@example.test | 90 days of food, 4 workouts a week with sets, reps and rising weights, weight every 2 days, goals |
| `seed_lapsed` | lapsed@example.test | Active from 75 to 31 days ago, nothing logged for the last 30 days |
| `seed_long_streak` | longstreak@example.test | A gym session every day for 59 days through yesterday |
| `seed_sub_trial` | subtrial@example.test | Trial (`trialing`), 5 days left; AI consent granted |
| `seed_sub_active` | subactive@example.test | Active yearly plan; AI consent granted |
| `seed_sub_billing` | subbilling@example.test | Billing issue (`past_due`), 6 days of grace left; AI consent withdrawn |
| `seed_sub_expired` | subexpired@example.test | Expired 3 days ago; AI consent withdrawn |
| `seed_sub_cancelled` | subcancelled@example.test | Cancelled, paid through for 12 more days; AI consent never answered |
| `seed_sub_refunded` | subrefunded@example.test | Refunded with 20 days of the period left, no access; AI consent never answered |
| `seed_load_01` to `seed_load_50` | load01@example.test to load50@example.test | `load` only, for `cmd/loadtest`: the heavy user's history, an active plan and 60 feedback messages |
| `seed_broken_streak` | brokenstreak@example.test | Daily sessions from 40 to 10 days ago, then none (streak 0, longest 31) |

Every other user never answered the AI consent question. The schema has no withdrawn marker: withdrawing sets `profiles.ai_consent_at` back to NULL, so a withdrawn user differs from one who never answered only by `updated_at` being later than `created_at`.

Notification settings are not seeded: they live on the device only (`src/lib/settings/store.ts`), and no table holds them.

Streaks follow the backend rule: consecutive days with a session, counted as current only if the last one was today or yesterday.

The seed does not create Clerk users, so the app cannot sign in as these users yet. Keep the `seed_` id: reset finds seed users by it.
