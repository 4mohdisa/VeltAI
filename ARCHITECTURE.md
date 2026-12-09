# Architecture

Three packages that build and deploy on their own: the Expo app (`src/`), the Go
API (`backend/`) and the marketing site (`web/`). The database schema is in
`supabase/migrations/`.

## App (`src/`)

- Expo Router screens are in `src/app/`, shared components in `src/components/`.
- **Data.** Screens read and write through `src/lib/data/` (some call
  `src/lib/api.ts` directly). Reads are hooks over zustand stores: each shows
  what the store holds, fetches, and reports an error if the fetch fails. Writes
  update the store first, then call the API. Most food and gym writes are in
  `mutations.ts`, scans in `scan.ts`.
- **API client.** Every request goes through `src/lib/api.ts`. It adds the Clerk
  token and the device time zone, retries only GETs, and refreshes the token
  once on a 401.
- **Offline queue** (`src/lib/offline/queue.ts`). A save that fails for a reason
  worth retrying is kept in secure storage and replayed when the app starts or
  comes to the foreground, under one idempotency key, so a replay cannot store
  it twice. A gym workout's key is its local row id. A food log's key is
  generated when it is saved and carried by its row. Each write carries the Clerk
  user id that queued it (`setQueueAccount`). After a sign-out or an expired session
  it waits for that user; another user's sign-in removes it. A first try on the wire
  at sign-out is never queued. Edits to a food already on the server are not queued.
- **Food log versions.** Each server row carries a `version`. An edit sends the
  version it was made on; a 409 keeps the edit on screen over the refetched row.
- **Sign in.** Clerk. With no publishable key the app runs in a local dev mode
  without sign in (`src/lib/auth/clerkEnv.ts`).
- **Purchases.** RevenueCat only. `src/lib/billing/purchases.ts` is the only file
  that loads the RevenueCat SDK; `src/lib/purchases/` reaches it through there.
- **Health.** `src/lib/health/` has a read only provider interface. The only
  provider today is a mock, and no screen uses it. `appleHealth.ts` holds an
  earlier HealthKit layer that also has a write call; its native module is not
  installed, so every call does nothing.
- **Languages.** en, es and fr files are in `src/lib/i18n/locales/`. New strings
  are English only; es and fr fall back to English for them.

## API (`backend/`)

One Go server (`backend/cmd/server`) with a package per area in
`backend/internal/`. Responses use the envelope `{ "data": ..., "error": null }`.
Every route and its auth rule is in [ROUTE_COVERAGE.md](ROUTE_COVERAGE.md).

A request under `/api/` passes, in order:

1. the time zone from the request,
2. Clerk token check (`internal/auth`),
3. rate limit, counted in Postgres (`internal/ratelimit`),
4. a check that the user's profile row exists,
5. the subscription gate (`internal/entitlement`),
6. the route.

Webhooks, the OAuth callback and the health checks sit outside this chain.

- **Subscription gate.** There is no free tier. A route needs a trial or an
  active subscription unless it is on the gate's short public list (for example
  subscription status, export, account deletion and feedback). A billing problem
  in its grace period and a cancelled plan also keep access until their expiry
  date. Expired and refunded do not. No access answers 402 with a reason; a
  subscription that cannot be read answers 503. `LUME_GATING_ENABLED` switches
  the gate off; it is on by default.
- **Database.** Postgres through a pgx pool, 10 connections unless set. The
  server never applies migrations; `deploy/migrate.sh` does
  ([backend/MIGRATIONS.md](backend/MIGRATIONS.md)). On start it seeds the shared
  exercise and cuisine libraries.
- **Subscriptions.** The RevenueCat webhook writes the state the gate reads.

## AI

- Gemini answers insights, the morning brief, Ask Lume and all scans. Claude
  (Anthropic) answers insights, the brief and Ask Lume only when
  `LLM_PROVIDER=claude`, and never scans.
- Scan model: `LUME_GEMINI_SCAN_MODEL`, default `gemini-3.5-flash-lite`.
- The server refuses AI calls from a user who has not given AI consent.
- **One daily limit.** Insights, the brief, Ask Lume, photo scans, pipeline scans
  and label scans share `LUME_AI_DAILY_LIMIT` per user per UTC day: default 20, 0
  turns it off. Only successful calls count. Over it, the brief and insights use
  plain text and the rest answer 429. Costs are in [AI_COSTS.md](AI_COSTS.md).

## Analytics

Off until the user opts in. The app sends event names, tags and counts. The
server refuses a whole batch that holds an event name it does not know, so
deploy the backend before an app build that adds an event.
