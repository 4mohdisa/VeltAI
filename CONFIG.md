# Lumo — Key & Config Checklist

> For the TestFlight run, use **[docs/ENV_SHEET.md](docs/ENV_SHEET.md)** — one
> fill-in-the-blank page with every variable the code actually reads, which side
> needs it, and the exact `eas env:set --environment preview` commands. This
> file stays as the narrative explanation of what happens when a key is absent.

Adding keys later is this checklist, not a hunt. Both app dev-mode fallbacks
mean the app boots fully navigable in Expo Go with NOTHING set — in a DEV
build. A release build with no Clerk key shows a hard configuration error
instead (no silent auth bypass), and grants no entitlement without a
RevenueCat key.

## App (.env at repo root — see .env.example)

`EXPO_PUBLIC_*` vars are inlined into the JS bundle at build time and are
**public by design** — only publishable keys belong here, never secrets
(enforced by `src/__tests__/secretsPosture.test.ts`). Restart the Expo dev
server after editing.

| Var | Where to get it | Absent ⇒ |
|---|---|---|
| `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk Dashboard → API Keys (pk_…) | Dev build: local dev auth mode (no ClerkProvider, one warning). Release build: hard config-error screen |
| `EXPO_PUBLIC_REVENUECAT_IOS_KEY` | RevenueCat → Project → API Keys → Apple (appl_…) | Dev build: billing-disabled mode (entitlement = dev flag, default entitled). Release build: not entitled |
| `EXPO_PUBLIC_API_URL` | Your deployed backend origin (https://…) | `http://localhost:8080` (dev only — a release build MUST set this) |

## Backend (backend/.env — see backend/.env.example)

A `backend/.env` file is loaded at startup for dev convenience; real env vars
always win. Production: set real env vars on the host.

| Var | Purpose | Required |
|---|---|---|
| `DATABASE_URL` | Supabase Postgres connection string | yes |
| `CLERK_SECRET_KEY` | JWKS fetch for JWT verification (sk_…) | yes |
| `CLERK_WEBHOOK_SECRET` | Svix signature check on POST /api/webhooks/clerk (whsec_…) | yes |
| `LUME_BASE_URL` | Public origin of the API — CORS, OAuth redirects, webhook URLs derive from it | yes (prod) — dev default `http://localhost:8080` |
| `PORT` | Listen port (set automatically by Railway/Fly/Heroku) | no — falls back to LUME_BASE_URL port, then 8080 |
| `LUME_TIMEZONE` | Fallback calendar TZ (IANA) for streak/brief math when a request has no `X-Timezone` header (the app always sends the device zone), and for the background sweep | no — default UTC; `Australia/Sydney` suits an Australian launch |
| `REVENUECAT_WEBHOOK_AUTH` | Shared secret for POST /api/webhooks/revenuecat | for billing sync |
| `REVENUECAT_WEBHOOK_AUTH_PREVIOUS` | The secret being retired. Set during a rotation so in-flight webhooks aren't dropped; unset it once traffic confirms it is unused | no |
| `CLERK_ISSUER` | Clerk Frontend API URL. Pins the JWT `iss` claim so a template token minted for another service can't authenticate here | prod: strongly recommended (warns if unset) |
| `LUME_ENV` | `production` turns on the strict startup checks and drops the Expo dev origin from CORS. Inferred from `PORT` when unset | no |
| `GEMINI_API_KEY` | Photo/label scan pipeline, and insights / morning brief / query by default | scan 503 and AI falls back to plain text without |
| `LLM_PROVIDER` | Text AI provider for insights / morning brief / query: `gemini` or `claude`. Anything else is fatal at startup | no — default `gemini` |
| `GEMINI_MODEL` | Gemini model for insights / brief / query (see AI_COSTS.md) | no — default `gemini-3.5-flash-lite` |
| `LUME_GEMINI_SCAN_MODEL` | Gemini model for photo, pipeline and label scans (pending owner approval) | no — default `gemini-2.5-flash` |
| `ANTHROPIC_API_KEY` | Only for the optional Claude fallback (`LLM_PROVIDER=claude`) | no — warned about only when the provider is `claude` |
| `LUME_AI_CACHE_SECONDS` | Same user + same AI input inside this window is served from memory, not paid twice. `0` disables | no — default `900` |
| `LUME_AI_DAILY_LIMIT` | Successful AI calls per user per UTC day: insights, brief, query, photo scans, pipeline scans and label scans share it. Over it the brief and insights use plain text, and the query and all three scans answer 429. `0` turns the cap off | no — default `20` |
| `USDA_API_KEY` | Optional last fallback for food search. Unset ⇒ USDA is skipped (the Australian table and Open Food Facts still answer) | no |
| `STRAVA_CLIENT_ID` / `STRAVA_CLIENT_SECRET` | Strava OAuth import | for Strava |
| `WHOOP_CLIENT_ID` / `WHOOP_CLIENT_SECRET` | WHOOP OAuth import | for WHOOP |
| `INTEGRATION_ENCRYPTION_KEY` | AES-256-GCM key for stored OAuth tokens. **`openssl rand -base64 32`** — the cipher base64-DECODES this and requires exactly 32 bytes. (`-hex 32` decodes to 48 bytes and fails closed with a 503; it was documented wrong here until 2026-07-29.) | for integrations |

### Subscription gating (server-enforced — see `internal/entitlement`)

| Var | Purpose | Default |
|---|---|---|
| `LUME_GATING_ENABLED` | Master switch for Pro enforcement. `false` opens every paid feature to everyone (promo periods only) | `true` |

### Limits and bounds (all env-tunable, no redeploy)

| Var | Purpose | Default |
|---|---|---|
| `LUME_RATE_AI_PER_MIN` | Per-user requests/min to the paid AI + scan routes | `10` |
| `LUME_RATE_WRITE_PER_MIN` | Per-user writes/min | `120` |
| `LUME_RATE_READ_PER_MIN` | Per-user reads/min | `300` |
| `LUME_MAX_QUESTION_CHARS` | Ask-Lumo question cap, in runes | `500` |
| `LUME_MAX_IMAGE_PIXELS` | Decoded-pixel ceiling, checked from the header before decode (decompression-bomb guard) | `40000000` |
| `LUME_SCAN_CONCURRENCY` | Concurrent scan-pipeline runs; over this returns 503 + Retry-After | `4` |
| `LUME_SCAN_TIMEOUT_SEC` | Deadline for one background pipeline run | `120` |
| `LUME_SUB_DEFAULT_TTL_HOURS` | Bounded expiry for a grant event that carries none (never infinite) | `36` |

A limit of `0` or less disables that rate-limit class. Rate-limit counters, webhook replay records and OAuth CSRF states all live in Postgres, so they hold across instances and restarts — see DECISIONS.md.

There is no free tier: every paid feature needs a trial or an active
subscription. Open without one: subscription status, reading and withdrawing AI
consent, revoking an integration, removing a push token, data export, account
deletion and feedback, plus the webhooks and the OAuth callback.

## Dashboard configuration (no code)

1. **Clerk**: enable Apple + Google SSO and the Email verification code
   strategy. Native API: allowlist the app scheme `lume://` (the SSO redirect
   derives from app.json `"scheme": "lume"` — must match).
2. **RevenueCat**: create the products (monthly and annual, prices set in App
   Store Connect, 7-day trial), an Offering (default), the **`pro`
   entitlement** (the exact identifier the app checks), and design the hosted
   Paywall for that offering. Set the webhook to
   `<LUME_BASE_URL>/api/webhooks/revenuecat` with the `REVENUECAT_WEBHOOK_AUTH`
   value as the Authorization header.
3. **App Store Connect**: the same two auto-renewing subscriptions.

## SDK notes

- Neither Clerk nor RevenueCat needs an Expo config plugin; both need a
  **native build** (`expo run:ios` / dev client). Expo Go: Clerk works
  (JS-only); RevenueCat does NOT (native module) — billing-disabled mode covers
  Expo Go.
- app.json has: `scheme: lume` (OAuth redirects), iOS `bundleIdentifier`,
  `buildNumber`, and all permission usage strings.
