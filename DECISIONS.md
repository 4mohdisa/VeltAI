# Lume — Decisions

**Superseded (30 Nov 2026), see the title above.** Lumo — Decisions

Every line here still governs live behaviour and would cause a bug or an App
Store rejection if silently reversed. Read this before changing behaviour; add
a line when you make a decision someone could accidentally undo. History lives
in git — this file is not a changelog.

## Auth

- The auth machine (`src/lib/auth/machine.ts`) is pure: `transition(state, event) → {state, effects}`, 6 states; `AppStateProvider` executes the effects. Nothing else computes auth state.
- `expired` keeps `isAuthenticated = true` so the UI never bounces during a silent refresh; `deleted` is a distinct state so cached data is hard-skipped (`mayHydrateCachedData`).
- **ClerkBridge deliberately does NOT dispatch `SIGNED_IN`** — the signup screen owns post-auth routing because the SERVER's onboarding status is the truth (the local store is empty on a fresh install). Re-adding it races the signup screen and the cold-start gate.
- `AUTH_DISPATCH_DESIGN.md` was not in the repo at round 722, so its wiring follows the line above: the screen that owns the routing dispatches (launch gate `COLD_START`, signup `SIGNED_IN`, paywall `ONBOARDING_COMPLETED`), and those three events carry no route effect, so the machine never routes against that screen. `authMachine.test.ts` assertions that pinned their routes now pin none.
- A null Clerk token does not end a session in the launch check, the idle check or the refresh after a 401: Clerk also answers null offline (React Native has no `navigator.onLine`). `ClerkBridge` then asks `GET /api/onboarding`, and only a 401 ends the session. The tests in `onboardingAnswersExpiry.render.test.tsx` that end a session on a null token now have the server answer 401; their assertions are unchanged.
- 401 handling: exactly ONE forced refresh (`getToken({skipCache:true})`) → retry → only then `UNAUTHORIZED` → `expired` → sign-out if the refresh fails.
- `SIGN_OUT` arriving in the `deleted` state is swallowed: the deletion purge ends the Clerk session, which echoes back as a sign-out, and must not bounce the user off onboarding.
- `AUTH_DISPATCH_DESIGN.md` (round 723) describes the dispatches as built.
- Round 722 as built, owner review pending: the launch gate uses Clerk's `isSignedIn` and the local flag, sign up and the paywall route on their own answers, and only `DebugOverlay` reads the machine's state (against "nothing else computes auth state").
- Round 722 as built, owner review pending: nothing in the app calls `mayHydrateCachedData`, so `deleted` does not hard-skip cached data by itself.
- Round 722 as built, owner review pending: the launch gate opens the tabs when the local flag says completed, even when the server answers not completed (against "the SERVER's onboarding status is the truth").
- Round 722 as built, owner review pending: a 401 takes at least two forced refreshes, the API client's and the machine's, and a failed refresh signs out only on the server's 401 (against "exactly ONE forced refresh").
- Round 722 as built, owner review pending: the deletion purge does not echo back: `ClerkBridge` consumes an app sign-out, and reports any other end as `SESSION_ENDED`.
- Round 722 as built, owner review pending: an expired session keeps the onboarding answers (against "`resetAllStores()` purges every zustand store").
- Round 722 as built, owner review pending: the paywall is the app's own, not the hosted one, and dismissing it does not complete onboarding (against the Billing section).
- Round 725 as built, owner review pending: a link that launches the app opens the launch gate and the screen it names is not opened (`src/app/+native-intent.tsx`); a link to the running app is unchanged.
- Email auth is **email-code (OTP)**, not passwords — fewer screens, no reset flow, doubles as verification.
- Machine-initiated sign-outs also end the Clerk session via `signOutSeam`; `resetAllStores()` purges every zustand store, the analytics buffer and the AI-consent key. Unsent writes in the offline queue wait for the same account (see Unsent saves, round 705); a deleted account's go.
- Dev/release posture (`isDevBuild()` in `src/lib/env.ts`): no Clerk key in a DEV build → local dev auth mode, fully navigable; no key in a RELEASE build → hard configuration-error screen, never a silent authenticated session.

## Billing

- **Entitlement identifier is exactly `pro`** — the app checks that string.
- The paywall is RevenueCat's **hosted** paywall (`presentPaywall()`); pricing and trial copy live in the RC dashboard, not in code. Dismiss-without-purchase still completes onboarding — entitlement gates features, not onboarding.
- `react-native-purchases` is native-only: lazy `require` behind the env key inside try/catch, so Expo Go degrades to billing-disabled mode instead of crashing. `__setPurchasesModule` injection implies billing-enabled (explicit test intent).
- Release build + no RevenueCat key ⇒ **not entitled**. The dev default-entitled flag is `__DEV__`-gated; there is no other grant path.
- Restore Purchases must exist in Settings **and** on the paywall (Apple requires it reachable from the purchase screen).
- The subscription screen shows only what the billing seam reports — never a hardcoded plan, price or date.

## Scan and learning

- **Identity corrections never move the portion multiplier**: a changed food name is a misidentification (→ `user_food_affinity`), not a portion error (`ClassifyCorrection`).
- Portion EWMA: a meal-scoped factor needs **≥3 samples** to outrank the food-level factor; uniqueness is `(user_id, food_name, coalesce(meal_type,''))`.
- Multi-image reconciliation is **geometry-based**; Gemini identification runs **once**, on the top-down image. Agreement = 1 − stdev/mean: **≥0.75** merges (top-down ×2 weight, confidence +15); **<0.75** surfaces both estimates + `needs_user_confirmation` (−20).
- Confidence bands: High ≥55, Medium ≥35. Band means update in SQL-side arithmetic — no read-modify-write race.
- Per-user Gemini context (`BuildUserContext`) is capped ≈400 tokens and omits any signal with fewer than 3 observations.
- `POST /api/scan` decodes through `decodeScanBody` and its `maxScanBody` (24 MB) in `backend/internal/scan/pipeline_handler.go`, like the pipeline and label routes: an oversize body is 413, not 400. The shared 20 MB `httpx.Decode` cap hides the size error and no longer applies to this route.
- Scan images are never persisted — `scan_images` stores angle/quality/geometry metadata only.

## Gym and energy

- ACSM formulas are pure (`backend/internal/energy/formulas.go`); kcal = MET · 3.5 · mass / 200 · minutes. `met_fallback` is always LOW confidence; an estimate, schema default or unknown bodyweight downgrades to MEDIUM.
- **Double-counting guard (within a session)**: the session-complete recompute sums ACSM-parameter exercises plus the MET path for the rest; the whole-duration fallback fires ONLY when the session logged no exercises.
- **Double-counting guard (across sources)**: a provider import is skipped when a same-day session of the same type with a duration within ±10 min already exists from another source (`IsCrossSourceDuplicate`); same-provider rows are excluded from that comparison because they dedupe exactly on the provider activity id (partial unique indexes on `strava_activity_id` / `whoop_workout_id` / `apple_health_uuid`). Ceiling: sessions store no start time, so two genuinely distinct same-type, similar-length workouts in a day from different sources will merge.
- Strava/WHOOP imports keep the **provider's** calories (`calculation_method='device'`) — imported parameters are for records and charts, never a recompute.
- Energy balance is anchored to the **device's** calendar: the app sends its local date as `?date=` / `?end=`, because food and gym logs are stamped with the device-local date and the server's `LUMO_TIMEZONE` day can differ near midnight.
- A same-day streak re-bump is a no-op, so idempotent replay is safe.
- Calorie targets are clamped to **[1200, 10000] kcal** at every write path — client store, onboarding adjust sheet, and `PUT /api/goals` (400 outside the band). The server is the trust boundary.
- Every LLM system prompt carries the medical guardrail (no medical/diagnostic advice, no extreme restriction, refer to a professional) — test-enforced.

## Data model and API

- Every route responds with the `{data, error}` envelope. All `/api` sits behind Clerk JWT middleware except `/health`, the signature-verified webhooks, and the state-token-verified OAuth callback.
- Migrations are **append-only**, and every `references profiles(id)` must declare `ON DELETE CASCADE` — enforced by a migration-parse test, because that cascade is what makes account deletion real.
- `scan_sessions.food_log_id` uses `ON DELETE SET NULL` (`20261201000002`): deleting a scanned food keeps its scan session, which scan accuracy and learning read, and only clears the link.
- The `20261201000002` constraint change is the one exception to the additive rule that replaces a foreign key; it is documented in `backend/MIGRATIONS.md`.
- `DELETE /api/profile` deletes the **Clerk identity first**, then the row; a provider failure returns 502 and leaves the row intact, so the app never claims a deletion that left the account able to sign in.
- `GET /api/export` must cover every user table — enforced by a test that derives the table list from the migrations, so a new user-data migration without an export entry fails CI. OAuth tokens are stripped from the export.
- Idempotency: partial unique indexes on `food_logs` / `gym_sessions` plus the `Idempotency-Key` header; the offline queue reuses one key across retries of the same mutation.
- RLS is enabled on every user table; the two shared libraries (`exercise_library`, `cuisine_food_library`) are seeded idempotently on startup and are authenticated-read.
- OAuth tokens are AES-256-GCM at rest; a missing `INTEGRATION_ENCRYPTION_KEY` returns 503 rather than ever storing plaintext.
- All backend config comes from env; `LUMO_BASE_URL` is the single public-origin source (CORS, OAuth redirects and webhook URLs all derive from it). `backend/.env` is a dev convenience — real env vars win.
- The app's API base is `EXPO_PUBLIC_API_URL` (dev fallback `localhost:8080`) — deploying must never require a code edit.
- Each backend feature package follows the store pattern: interface + Postgres implementation + hermetic fake.

## Privacy

- **App analytics are first-party only** (`POST /api/analytics/events`): a third-party SDK would make the app's stated "no ad or tracking SDKs" promise false. A typed 12-event allow-list is enforced on both client and server; properties are scalar tags, never PII; the user id comes only from the verified token.
- The analytics opt-out is a **persisted privacy choice** (secure-store): it survives restart AND sign-out — `reset()` deliberately does not clear it, because "off means fully off" is a published claim.
- Third-party-AI consent (guideline 5.1.2(i)): one persisted acknowledgment gates every point where data leaves for Gemini or Anthropic — photo/label capture, Ask-Lumo, the insights screen and the morning-brief fetch. Nothing is uploaded and no AI endpoint is called before it. Cleared on sign-out.
- Health data is never used for advertising and never shared beyond the disclosed processors.
- The iOS privacy manifest lives in `app.json` (`ios.privacyManifests`), not in `/ios`, which is git ignored and rebuilt by prebuild. Its collected data types follow `PRIVACY_DATA.md`; update both together.
- Removed iOS prompts (PHASE4 row 12a): Face ID (`expo-secure-store` `faceIDPermission: false`, nothing uses `requireAuthentication`) and Motion (`expo-sensors` `motionPermission: false`, only the debug Accelerometer is used and it needs no prompt). Turning either back on needs the plugin option and an es and fr string in `src/lib/i18n/infoPlist/`.

## UI conventions

- `src/lib/design/tokens.ts` is the single styling source. `tertiaryLabel`/gray400 is for glyphs and placeholders only — meaningful text below 18pt uses `secondaryLabel` (AA contrast).
- Keyboard avoidance lives in the four shared scaffolds (`Screen`, `OnbScaffold`, `SheetContent`, `BottomSheet`); screens must not roll their own.
- Shared chrome uses `minHeight`, never fixed `height`, around text that scales with Dynamic Type.
- Destructive actions render in `accent.red` — the one functional-colour exception to the monochrome palette.
- No animation ships ungated by Reduce Motion, and there are no spring physics anywhere (timing curves only).

## Testing and tooling

- **No render tests by design** — device QA happens via TestFlight. Backend tests are hermetic (fake stores, `httptest`, generated JWT keys).
- Jest runs babel-jest with the node environment (jest-expo's winter runtime crashes here); `expo/virtual/env` and `expo-secure-store` are `moduleNameMapper` mocks, because babel-preset-expo rewrites `process.env.EXPO_PUBLIC_*` reads into that ESM module.
- Run backend tests from inside the monorepo — `tests/migrations` reads `../supabase/migrations`.
- `src/__tests__/secretsPosture.test.ts` fails the build on any non-`EXPO_PUBLIC_*` env read, server-secret name, or key-shaped literal in client code.
- Kept deliberately despite looking dead: `src/lib/health/appleHealth.ts` (guarded no-op seam for the future native module), the scan learning helpers (`PickCalibrationFactor` / `HourBucket` / `UpdateBandMean` — unreachable from main but test-covered documentation of the SQL-side logic), and `gym.Register` (a byte-compat delegate the tests call).
- Lint gotcha: `web/` uses `@next/eslint-plugin-next`'s native flat config — `eslint-config-next`'s FlatCompat path crashes under ESLint 9.

## Web and deployment

- `/web` is a third independent package: Next.js App Router with `output: 'export'` — pure static HTML, zero backend calls, no workspace tool. The root tsconfig excludes it.
- Vercel config lives in `web/vercel.json` (`outputDirectory: "out"`) because the project's framework preset is "Other" and Vercel otherwise looks for `public/` and fails the deploy. `turbopack.root` pins `web/` as its own workspace root so the monorepo lockfile isn't inferred.
- The social card is a **committed `public/og.png`**, not an `opengraph-image` route: under `output: 'export'` that route emits an extensionless file, which static hosts serve as `application/octet-stream` and every crawler ignores. Regenerate with `node web/scripts/make-og.mjs`.
- Site GA4 is consent-gated: it loads only when `NEXT_PUBLIC_GA_ID` is set, the visitor accepts, and DNT/GPC is off.

## Product

- **The app is named Lume and its scheme is `lume`** (`app.json`: slug `lume`, bundle id `fit.lume.app`). The backend's OAuth return link uses `LUME_APP_SCHEME`, whose default `lume` is pinned to `app.json` by a test (`src/__tests__/noFabricatedData.test.ts`). Whether the Clerk dashboards allow `lume://` is an owner check.
- **Superseded (30 Nov 2026), see the rewritten line above.** **The Veltai → Lumo rename is not done**: bundle id, slug and scheme are an App Store identity change, and the Clerk scheme allowlist and SSO redirects derive from `scheme: "veltai"`. A human must decide. The complete list of every affected file is in SUBMISSION_READINESS.md §4, split by whether a change is destructive, user-visible, or plumbing. The OAuth deep link no longer hardcodes a *third* scheme (`lumo://`) — both sides now derive from `app.json`, pinned by a test.
- The app is fully navigable keyless in a dev build (mock-seeded stores) — that is the Expo Go development mode, protected by the release-build guard above.
- `LICENSE` is Expo scaffolding boilerplate and does not license this codebase; the default is all rights reserved until the owner picks one.

## Entitlement and limits

- **Every route is gated by default, SERVER-side** (`backend/internal/entitlement`): one policy table wraps the authenticated mux, there is no free tier, and a route needs a trial or an active subscription (or a paid period or grace not yet over). A public route must be listed on purpose in `PolicyFor`, and `TestEveryRouteIsGatedOrPublic` fails when a route is public without being named in the test's own public list. A client-only gate is bypassable by anyone holding a valid token.
- **The gate fails closed**: an unverifiable entitlement answers 503 (not 402, since the user may well be paying and we could not check), a missing identity 401 and a missing subscription store 503. `LUME_GATING_ENABLED=false` is the only switch that opens it. AI calls, scans included, have one daily limit, `LUME_AI_DAILY_LIMIT`, counted in `ai_daily_usage`.
- **Superseded (30 Nov 2026), see the first two points of this section.** **The free/Pro split is enforced SERVER-side** (`backend/internal/entitlement`) as ONE policy table wrapping the authenticated mux — a new route is FREE by default and must be listed to be gated, so the whole paid surface is auditable in one file. A client-only gate is bypassable by anyone holding a valid token.
- **Superseded (30 Nov 2026), see the first two points of this section.** **Never gated, permanently**: manual/search/barcode logging, reading your own data, account management, data export, account deletion. Gated: AI scans beyond the daily free allowance, AI insights/brief/query/rebuild, and the Strava/WHOOP integrations — everything with real marginal cost.
- **Superseded (30 Nov 2026), see the first two points of this section.** The gate **fails closed**: an unverifiable entitlement returns 503 (not 402 — the user may well be paying and we could not check), a missing identity 401, a misconfigured gate 503. Free-tier limits are env-tunable (`LUMO_FREE_SCANS_PER_DAY`, `LUMO_GATING_ENABLED`) so generosity changes without a redeploy.
- **Superseded (30 Nov 2026), see the first two points of this section.** The free scan quota counts existing `scan_sessions` rows for the day rather than a new counter table — every paid Gemini call already writes exactly one, so there is no second source of truth to drift.
- **Rate limiting runs after auth and before entitlement**: it keys on the verified user id, so a flood costs one counter write rather than a subscription lookup. Counting is shared in Postgres through `ratelimit.NewShared` (`backend/cmd/server/main.go`), so every instance uses one budget.
- **Superseded (30 Nov 2026), see the rewritten line above.** **Rate limiting sits after auth and before entitlement**: it keys on the verified user id, and rejecting a flood in memory avoids running a subscription + scan-count DB lookup per request. Per-process by design (documented ceiling).
- **`TRIAL_DAYS` (7) is the single source of truth** for every trial mention; the RevenueCat dashboard must match it, because the store is what actually charges. A mismatch is a 3.1.2 rejection and a chargeback risk.

## Untrusted input

- Image bounds are checked with `image.DecodeConfig` (header only) BEFORE any full decode: the byte-size cap bounds the *compressed* payload, not the decoded bitmap, so it is no defence against a decompression bomb.
- Every goroutine that touches image bytes carries its own `recover()` — Go's recover only covers the goroutine that defers it, so a parent-only recover protects nothing.
- **Model output is untrusted input**: Gemini's JSON is range-clamped and length-truncated before it reaches the DB (NaN/Inf rejected). A hallucinated or hostile response must never write absurd values.
- User text reaches a prompt ONLY inside a delimited `<user_data>` block, with a system-prompt rule that content there is data and never instructions; the delimiters are stripped from the content so it cannot forge its own closing tag.
- The scan-correction endpoint feeds a GLOBAL calibration table, so its inputs are bounded — one user must not be able to skew every user's confidence bands.

## Operational posture

- Startup **fails loudly** on missing `DATABASE_URL` or `CLERK_SECRET_KEY`, and on a localhost `LUMO_BASE_URL` in production; every other absent secret logs a warning naming the feature that will 503. A process that answers a green `/health` while 401ing every request is worse than one that refuses to boot.
- JWT verification pins the issuer (`CLERK_ISSUER`) and rejects non-session token types: Clerk signs every token for an instance with the same keys, so without this a JWT-template token minted for another service would authenticate here as a full session.
- The Expo dev origin is in the CORS allowlist only outside production.
- A RevenueCat grant with no expiry gets a **bounded** default TTL — nil must never mean "never expires", or a single malformed event is permanent free Pro. `TRANSFER` requires consistent preconditions and no-ops rather than deleting a target row it cannot justify.

## Offline queue

- The gym flow (create session → N exercises → complete) is queued as **ONE ordered unit** with a shared idempotency key: steps run only after the create succeeds and against the id it returned, so a half-flush can never orphan exercises. Replay cannot create a second session (backend partial unique index on the idempotency key).
- A FULL workout always writes even if the day is already logged — silently discarding exercises someone just performed is worse than a second session row. The dashboard quick-log keeps its once-a-day guard.

## Deployment

- **Runtime state lives in Postgres, not process memory**: rate-limit counters, webhook replay records and OAuth CSRF states. In-memory versions were correct on one instance and silently wrong on two — limits allowing N× the rate, replays landing twice, and OAuth callbacks failing whenever they hit the instance that did not issue the state. Each uses a single atomic statement (`ON CONFLICT DO UPDATE ... RETURNING`, `ON CONFLICT DO NOTHING`, `DELETE ... RETURNING`), never read-then-write, so concurrent callers cannot both win.
- All three **fail closed**: a store error denies with 503 rather than falling back to a per-process count that would let a flood through. The cost is that a database outage takes the API down instead of degrading — accepted, because every handler needs the database anyway.
- **Deploy order is load-bearing**: migration `20260729000001` must be applied BEFORE the new binary starts, or the limiter's increment errors and (by design) every `/api/` request answers 503. Binary-only rollback is safe; migration-only rollback is not.
- **The RevenueCat webhook accepts two secrets** (`REVENUECAT_WEBHOOK_AUTH` + `_PREVIOUS`), compared in constant time with no early return (an early exit would leak which one matched). Rotation is otherwise a choice between downtime and dropped webhooks, and a dropped RevenueCat event silently costs a paying user their access.
- **`INTEGRATION_ENCRYPTION_KEY` is `openssl rand -base64 32`, not `-hex 32`** — the cipher base64-decodes it and requires exactly 32 bytes. CONFIG.md documented hex until 2026-07-29; following it produced a confusing 503 on every integration route.
- **The API binds 127.0.0.1 only; nginx is the sole public entrypoint.** Docker writes its own iptables rules that bypass ufw, so a container published without the loopback prefix is internet-reachable while `ufw status` claims the port is closed.
- **Compose is the primary deployment**, systemd the documented alternative — the image is identical to what was tested, limits/logging/healthcheck/read-only rootfs are declarative, and rollback is a tag swap. The image is distroless and non-root (uid 65532) with a read-only root filesystem, so the healthcheck is the binary probing itself (there is no shell to curl with).
- **Migrations never run on container start.** An auto-migrating container that crash-loops runs migrations in a loop against production; `deploy/migrate.sh` is explicit, requires typing `apply`, runs each migration in one transaction with its bookkeeping row, and detects drift by checksum.
- **Base images ship as tags marked PIN ME**, with the digest-resolution step in the runbook: an invented digest fails confusingly and could be mistaken for a verified one.
- **Food logs go through the offline queue**, not a direct API call: the food store has no cross-restart persistence, so a write refused by the backend (offline, 5xx, 429) previously existed only in that session and was gone at next launch.

## Marketing site (`/web`) — redesign, 2026-08-02

- **Token parity is exact, and one site-only colour was deleted to get there.** `web/app/tokens.css` mirrors `src/lib/design/tokens.ts` value for value. The old site defined `--zone: #f6f5f2`, a warm grey it called "the site-only warmth"; the app has no such colour, so it is now `#FAFAFA` (`color.gray50`). The site may breathe more than the app — larger type, more whitespace — but it may not introduce a colour the product does not have.
- **No webfonts. The system stack IS the app's typeface.** Hanken Grotesk and IBM Plex Mono (two faces the app does not contain) were removed in favour of `-apple-system` → SF Pro, `ui-rounded` → SF Pro Rounded for numerals, `ui-monospace` → SF Mono for the instrument-label voice. Better type parity on the devices that matter for an iOS app, zero font-swap layout shift, and no render-blocking fetch — the rare change that wins on fidelity and Core Web Vitals simultaneously.
- **Two type scales, namespaced.** `--app-*` carries the app's exact point values and is used only inside the phone frame, so the rendered screen is proportionally identical to the real app. `--web-*` is an editorial scale for the page. That is the only intentional divergence and only in size: shipping 56pt phone type to a 1440px browser is a category error, not fidelity.
- **The device frame uses Apple's real corner path, not `border-radius`.** iPhone 17 Pro Max is 440×956pt with a **continuous** 62pt corner whose curve runs 85pt inward. A circular arc reads visibly too tight, so the frame clips to the bezier path from Apple's CoreSimulator framebuffer mask. Aspect is the exact 110:239, not the marketed 19.5:9 (off by ~0.3%, which is visible over 900pt).
- **Hand-rolled rAF scroll, no Framer Motion.** ~40–60KB gzipped to do what forty lines does, on a static-export page where LCP is the point, and it would have been the only runtime dependency beyond React. Transform and opacity only; geometry cached and re-measured by a ResizeObserver so the scroll handler never reads layout.
- **The static layout is what ships in the HTML; pinning is a post-mount upgrade.** `beats--pinned` appears zero times in the export. That is what makes reduced-motion a *complete* page rather than a frozen first frame, and it removes hydration mismatch and CLS by construction.
- **Nothing adopted from 21st.dev.** Its components are Tailwind-classed JSX and this project has no Tailwind, so adopting one means either a dead `className` string or installing a second token system that would drift from the CSS custom properties. Its ranking also selects for exactly the aesthetic the design bans.
- **"Coming soon" is a status readout, not a button.** Lumo is not on the App Store; anything pressable is a promise the page cannot keep. `grep status__dot` finds every place that changes on launch day.
- **The Cal AI accusation was investigated and NOT published — it is false as written.** The removal (April 2026) was for subscription-billing violations, lasted days, was reversed, and the app is currently top-10 in its category; the accuracy finding (July 2026) is a four-app aggregate from an unreviewed conference abstract with no per-app figure. Naming a competitor for a defect they were not penalised for is s18 Australian Consumer Law exposure. The generic version was also declined: citing it implies "…but Lumo is accurate", and Lumo's estimates have never been benchmarked against weighed meals. The honesty section argues from method and optics instead — entirely true and entirely ours.
- **Seven false feature claims were removed from the site.** Most seriously: an Apple Health integration that exists in no form (the seam's only importer is its own unit test), and a `585±65 kcal` range that was the homepage's central visual — the app computes no interval anywhere. Full list in LANDING_REDESIGN.md §6.
- **`scripts/check.mjs` runs against the exported HTML, not source.** Source contains the banned words legitimately, in comments explaining why they are banned; only what ships can be meaningfully audited. It asserts no rating, user count, testimonial, press mention, affirmative Apple Health claim or `±` range — the backstop against a fourth fabricated-data incident.
- **`overflow-x: clip` on `html`, never `hidden` on `body`.** Setting `overflow-x: hidden` forces `overflow-y` to `auto`, which turns the element into a scroll container. `clip` suppresses overflow without creating one. It is a backstop only — no element overflows at 320/768/1440/2560.

## Legal pages — scaffold, 2026-08-02

- **The section STRUCTURE is canonical in `legal/manifest.json`; the CONTENT is duplicated, and a check enforces the match.** Option (a) — one shared module rendered by both web and app — was rejected despite the content shape allowing it, because the packages deliberately have no cross-imports (README: "Each package builds, tests and deploys on its own"). Proven by trying it: `import manifest from '../../legal/manifest.json'` fails the Next build outright, because the manifest is outside the package root. The manifest is therefore read only by checks, never bundled — the same pattern `backend/tests/migrations` already uses to read `../supabase/migrations`. Duplication a test enforces beats an import that breaks an architectural rule. Enforced by `web/scripts/check-legal.mjs` and `src/__tests__/legalParity.test.ts`; both fail if either surface drifts, including on the `lastUpdated` date.
- **Option (b), linking the app out to the hosted pages, was rejected for the reason the brief anticipated**: an offline user would dead-end, and Apple requires Terms and Privacy to be reachable in-app. A test now asserts both are linked from sign-up and from the paywall, and that neither route is behind an auth gate.
- **Three content kinds, enforced by the type system**: `p` (safe to assert), `todo` (placeholder), `verified` (read from the code, carrying the file that proves it). A `Block` cannot be ambiguous. Placeholders render as hairline-boxed monospaced blocks with a TODO label — in the site's own language, no yellow, no warning triangle — because a placeholder that reads as prose is a trap for the person who has to replace it.
- **`npm run check:legal` is deliberately NOT in `npm run verify`.** It exits 1 while any TODO remains, which is the correct gate for a policy but the wrong gate for everyday work: a check that is expected to fail gets muted within a day, and then it protects nothing. `verify` prints a reminder to run it instead.
- **`profiles.ai_consent_at` was NOT cited as verified, because it does not exist on this branch.** The brief asked for it. `grep -rn consent backend/` returns nothing on main; the server-side gate lives only on the unmerged `audit/submission-readiness` branch. What is real today is a DEVICE-LOCAL acknowledgement (`src/lib/ai/consent.ts`) covering disclosure to Gemini and Anthropic only — not a general consent to collect health information. Describing a server-side consent record that is not deployed would be exactly the documented false representation this task exists to avoid, so the policy says what exists and marks the rest TODO.
- **The invented subscription prices were removed from the app, not just the site.** `src/app/legal/terms.tsx` was still shipping "US$8.99 per month or US$49.99 per year" — figures that appear in no code and in no configured App Store product. A test now fails if any price string returns to either in-app legal screen.
- **The health disclaimer is written in full rather than left as a placeholder.** It is standard, the app already ships the same substance, and a *missing* health disclaimer is worse than a scaffolded one for a product that estimates calories.
- **No price, no retention period, no entity detail, no consent mechanism and no liability clause is asserted anywhere.** All are TODO. The liability clause in particular was deleted rather than adapted: the previous US-style "as is, no warranties of any kind" exclusion is incompatible with non-excludable Australian Consumer Law guarantees and may itself be misleading conduct under s18.

## TestFlight gate audit (2026-08-05, branch `audit/testflight-gate`)

- **`audit/submission-readiness` was never merged into `main`.** Its 3 fix
  commits (fabricated data, server-side AI consent + migration, onboarding
  wiring) plus `scripts/check-assets.mjs` and `noFabricatedData.test.ts` were
  absent from `main`, while `SUBMISSION_READINESS.md` — which describes them as
  fixed — lived only on that branch. Merged onto the gate branch; the merge is
  clean and `main`'s later web/legal work is preserved. **If this is ever
  reverted, all twelve fabricated-data defects return.**
- **Scan confidence bands belong to the SERVER.** `src/lib/food/confidence.ts`
  mirrors `backend/internal/scan/pipeline/confidence.go` (High ≥55, Medium ≥35)
  and the server's `label` wins when the payload carries one. Do not reintroduce
  client-side thresholds: the pipeline's positives sum to ≤65 and `single_angle`
  is always −10, so a perfect single-angle scan is exactly 55 — any client
  constant above that makes green unreachable and paints every real scan red.
  `src/__tests__/scanConfidence.test.ts` reads the Go source to fail on drift.
- **The "Why?" panel renders only server-computed factors.** It must never
  synthesise a breakdown from the score. When `scan_results.confidence.factors`
  is absent it says so. This is the product's provenance surface; inventing its
  contents is the sharpest contradiction it can ship.
- **The confidence badge shows a band word, not a percentage.** The score is a
  bounded points total, not a probability, and must not be framed as one.
- **`templateExerciseCols` is split from `templateExerciseFrom`** so a caller
  needing an extra column widens the select list rather than appending after
  `FROM`. Appending a JOIN without widening it is what made three
  `/api/gym/template-exercises` routes 500 on every request.
- **Every route accepting a caller-supplied `scan_session_id` must check
  ownership** (`GetScanSessionOwner`) *and* scope its mutating SQL by `user_id`.
  `/confirm` was missed while `/correction` and `/feedback` checked.
- **Every paid Gemini call site must write exactly one `scan_sessions` row**, and
  write it *before* the call. `CountScansToday` counts those rows and nothing
  else; `/api/scan/label` wrote none, so free-tier users had an unmetered
  billable path. A new AI endpoint without a session row silently escapes quota.
- **Auth-token round-trips are bounded** (`EXPO_PUBLIC_API_TOKEN_TIMEOUT_MS`).
  `getToken()` performs real network I/O and sat outside the request deadline,
  so a hung token call hung every API call in the app forever.
- **The offline queue flushes on AppState `active`, not only at launch.**
  There is no NetInfo dependency; foregrounding is the reconnect proxy.
- **The calorie floor is sex-aware** — 1500 male / 1200 female / 1350 other — in
  `deriveTargets.ts` and `derive.go`, which must stay identical. A flat 1200
  recommends the female minimum to men (1.4.1).
- **Backend SQL needs a real database to be tested.** `tests/gym_schedule`
  substitutes an in-memory fake, which is why 22-vs-23 columns shipped.
  `tests/gym_schedule/schedule_pg_sql_test.go` runs the real store against
  Postgres, gated on `LUMO_TEST_DATABASE_URL`. Prefer extending it over adding
  more fake-backed coverage.
- **`ios/` is disposable prebuild output.** It is gitignored and drifted: it
  declares five permissions `app.json` does not, and predates RevenueCat. Always
  `npx expo prebuild --clean -p ios` before a build.
- **Migrations are Supabase-specific** — they require the `authenticated` /
  `service_role` roles and `auth.uid()`/`auth.jwt()`. Correct for the documented
  target (pooler, port 6543); they will not apply to a vanilla Postgres/RDS.

## Scan → confirm reconciliation (2026-08-06)

- **A confirmed scan produces exactly ONE `food_logs` row, and it is the row the
  pipeline already created.** `POST /api/scan/confirm` now UPDATEs that row
  (`scan.claimPipelineLog`) instead of inserting a second one, setting the
  user's corrected values and `status = 'confirmed'`. It falls back to INSERT
  only when there is nothing to claim: no `scan_session_id`, a session with no
  `food_log_id`, a row owned by someone else, or a row the user discarded.
  **Why server-side:** client de-duplication would only hide the extra row —
  `GET /api/food/summary` sums `food_logs` directly, so the day's total would
  still have been wrong for anything reading the API rather than the store.
- **The claim is gated on `status IN ('analyzing','ready')` and `FinishScanLog`
  carries the mirror predicate `AND status = 'analyzing'`.** Together these make
  both completion orders safe: a user can confirm before the background pass
  lands, and a late pass then updates zero rows instead of overwriting their
  corrected values and dragging the row back to `ready`. Updating zero rows is
  the correct outcome there, not an error.
- **`mealsFromLogs` carries `status` through.** It used to drop the field, so
  every hydrated row looked confirmed and `foodStore.recompute`'s under-review
  exclusion could never fire on fetched data — a scan awaiting review counted
  toward the day as soon as the log refreshed.
- **`'analyzing'` is deliberately NOT excluded from meal totals.** A placeholder
  row carries zero macros on both sides (`CreateAnalyzingLog` inserts 0s), so
  excluding it would change no total and would only hide the optimistic row from
  its meal. An existing test pins this; it was right and was left alone.
- **The offline queue's idempotency key is untouched.** It lives in
  `food.CreateLog` / `gym` (the `Idempotency-Key` header path), not in
  `scan.SaveConfirmed`, which the queue never replays.

## The rename to Lume (2026-08-06)

- **The product is `Lume`. The bundle identifier is `fit.lume.app`.** Chosen over
  `app.lume.lume` because it is the correct reverse-DNS form of `lume.fit`, the
  domain the product actually owns; `app.lume.lume` only mirrored the old
  `app.veltai.veltai`, which was itself malformed. **Nothing has been submitted,
  so this was the last cheap moment to change it** — after the first upload the
  bundle id is permanent.
- **`LUMO_*` env vars became `LUME_*`, with the old names still honoured.**
  `config.lookup()` tries `LUME_X`, falls back to `LUMO_X`, and logs a one-time
  deprecation warning. Nothing silently reverts to a default because a variable
  "disappeared" from a deployment. Delete the shim once no environment exports
  `LUMO_*`.
- **Secure-store key prefixes moved `veltai.` → `lume.`, with no migration.**
  There are no production users, so nothing was stranded. **Had there been, this
  would have signed every user out and reset their onboarding and analytics
  opt-out flags** — the keys are the storage identity, and renaming them orphans
  the old values rather than moving them. A real rename after launch needs a
  read-old-write-new migration on first launch.
- **The Go module path moved `lumo/backend` → `lume/backend`.** Mechanical and
  compiler-verified; it is invisible to users but was the last place a third
  name survived.
- **Migration file contents and filenames were NOT touched.** `deploy/migrate.sh`
  stores a SHA-256 of each applied migration and reports `DRIFT` when a file
  changes afterwards. Editing even a comment in an applied migration would make
  a correct deployment look corrupted. `supabase/migrations/20260711000001_
  initial_schema.sql:1` still says "Lumo initial schema" on purpose.
- **`lumofit@gmail.com` was deliberately left alone.** It is a real mailbox that
  receives support email; renaming it to `lumefit@` would point support at an
  address that does not exist. `productName.test.ts` asserts it survives, so
  nobody "tidies" it into a dead address later.
- **`src/__tests__/productName.test.ts` fails if `veltai` or `lumo` reappears in
  `src/`, `web/` or `app.json`** (mailbox excepted). Historical comments were
  reworded to describe the old bugs without naming the dead schemes, rather than
  adding a per-line opt-out marker that would erode the guard.

## Debug capture system (2026-08-06)

- **The gate is `EXPO_PUBLIC_DEBUG_CAPTURE === '1'`, never `__DEV__`.** TestFlight
  builds are release builds, so `__DEV__` is FALSE there — the capture system has
  to run in exactly the build `__DEV__` excludes.
- **The debug tree is excluded at the MODULE BOUNDARY, not hidden behind a
  conditional.** `metro.config.js` resolves `@/debug/impl` to `src/debug/stub.ts`
  when the flag is off. Folding `if (false)` away still leaves the `require`
  edges, so the UI, `react-native-view-shot` and the report store would be
  bundled — unreachable, but present. **Verified empirically**: the debug UI
  strings appear 0 times in a production export and once in a flagged one, and
  the flagged bundle is 142,419 bytes larger.
- **`eas.json` `production` must never set the flag.** A debug overlay in a
  shipped app is a 2.3.1 hidden-feature rejection, and these reports contain
  screenshots of a health app. `src/__tests__/debugGating.test.ts` fails if any
  store-distributed profile sets it, and if any profile that sets it is not
  `distribution: internal`.
- **`/api/debug-reports` remains in the production bundle as a dead API method.**
  It is a string and an unused function on the shared `api` object; no code path
  reaches it because the store is stubbed out. Removing it would mean splitting
  the api client, which is not worth it — but it is why the string greps as
  present.
- **Reports are written to the filesystem BEFORE any network attempt.** The
  tester is alone with a phone for a week or two; a report lost to an unreachable
  backend is the one that mattered. Sync is a secondary copy, upserted on
  `(user_id, client_id)` so a retry after regaining signal never duplicates.
- **Automatic captures are filed as drafts and never interrupt.** Shake,
  ErrorBoundary, unhandled rejection and API 5xx/network all file silently. Only
  the bubble's long-press opens a sheet. `syncPending` skips drafts until they
  are promoted.
- **Breadcrumbs reuse the first-party analytics events** rather than building a
  second trail that could disagree with the first.
- **Redaction happens at capture time, not export time.** The reports are pasted
  into a chat window, so a bearer token that reached disk has already travelled
  too far. Bearer/Basic headers, bare JWTs, credential-shaped JSON keys, Clerk/
  RevenueCat/Google key shapes and base64 image payloads are all stripped before
  anything is written.
- **`debug_reports` is covered by `GET /api/export`** (the screenshot as a
  presence flag, not inlined) and cascades on account deletion like every other
  user table. The existing `TestExportCoversEveryUserTable` caught this — it was
  a real gap, fixed in the code rather than by relaxing the test.
- **The store uses `expo-file-system/legacy`.** The new `File`/`Directory` API is
  a much larger surface for what this needs. Revisit if legacy is removed.

## Documentation posture after the rename (2026-08-06)

- **Living docs were renamed; historical reports were not.** `STATUS.md`,
  `CONFIG.md`, `DEPLOY.md`, `README.md` and `FIRST_HOUR.md` describe the current
  system, so they say Lume. `SUBMISSION_READINESS.md`, `TESTFLIGHT_READINESS.md`,
  `CLEANUP_REPORT.md`, `SECURITY_AUDIT.md`, `LANDING_REDESIGN.md` and
  `FIRST_RUN_CHECKLIST.md` are point-in-time records of a state that used the old
  names — renaming inside them would make them describe something that never
  happened.
- **Two STATUS.md claims were false and are now struck through rather than
  deleted**: the OAuth CSRF state store has been a Postgres table since the
  AWS-hardening work, and the app version/build are no longer hardcoded (they
  derive from `src/lib/appVersion.ts`). Its verification baseline also cited test
  counts that were never right.

## Final pre-TestFlight audit, Part 1 — Supabase (2026-08-06)

- **The Supabase MCP was not actually connected for this audit.** No MCP tools,
  no `DATABASE_URL`, no CLI login exist in this environment, so every claim
  about the LIVE database (applied migrations, live RLS, advisors, data state)
  remains unverifiable from here. Substitute proof: all migrations were applied
  in order to a real local Postgres 17 and the backend audited against that.
  Live verification is on the owner's list in FINAL_AUDIT.md.
- **The debug_reports migration could never have applied.** Its four RLS
  policies compared `auth.uid()` (uuid) to `user_id` (Clerk text) — a type
  error every Postgres rejects. Applied transactionally the whole migration
  rolls back, so the live table almost certainly does not exist and debug sync
  would have failed silently for the entire testing fortnight. Rewritten to the
  house pattern (`user_id = (select auth.jwt()->>'sub')`, one `for all` policy)
  and proven: all 14 migrations now apply clean from an empty database.
- **Eight foreign keys had no covering index** (notably `recipes.user_id`,
  which the recipes list hits on every request). Added
  `20260806000002_fk_covering_indexes.sql`; zero uncovered FKs remain.

## Final pre-TestFlight audit, Parts 2–7 (2026-08-06)

- **The fabrication engine was the pipeline's own "always yield one item"
  philosophy.** `MergeResults` and `IdentifyFoods` invented a whole-plate
  "Unknown food" whenever Gemini failed or answered garbage, and the handler
  wrote every outcome as 'ready' — 'failed' existed nowhere. Removed at the
  root: zero estimates → status 'failed' → the client's failed-scan card.
  Three tests that pinned the fabrication were rewritten and say so.
- **Scan identity must survive hydration.** The refresh-shaped double-count
  (save-after-refresh INSERTing a second row) existed because mealsFromLogs
  carried `status` but dropped `scan_session_id`. The mapper now carries the
  session id, the server log id and the confidence payload; hydration dedupes
  by session; discard deletes the server row; a replayed confirm returns the
  claimed row server-side. Five new/extended real-Postgres tests pin all of it.
- **Consent is enforced where the data leaves.** The three Gemini scan routes
  now check `profiles.ai_consent_at` server-side (optional-interface seam,
  compile-asserted on PGStore, fail-closed). Withdrawal exists in Settings →
  Privacy (server record first, then the device flag), and an offline accept
  self-heals by re-asserting the idempotent server write once per launch.
- **The gate now includes the real-Postgres tests.** 506 backend tests, 0
  skipped, with `LUME_TEST_DATABASE_URL` set; the old "569" was 560 + 9
  silent skips, and the 9 were the proofs that mattered.
- **Deliberately NOT fixed this pass** (documented in FINAL_AUDIT.md): gym
  step replay dedup, streak RMW lock, RevenueCat TRANSFER transaction,
  remaining queue-bypassing writes, graceful shutdown, /health DB ping,
  Go scan-learning dead code (its deletion would drop the crosscheck suite),
  analytics opt-out-vs-opt-in (owner decision), global AI spend ceiling
  (owner sets billing caps).

## Onboarding agent run (2026-08-08)

- **"Prefer not to say" now floors at 1,500 kcal, not 1,350.** The midpoint was
  the wrong shape of answer: under guideline 1.4.1 the cautious choice must not
  purchase a more permissive safety limit. We do not know that an unspecified
  user is not male, so they get the limit that is safe for everyone. Enforced
  identically in `backend/internal/goals/derive.go` and
  `src/lib/onboarding/deriveTargets.ts`, and by `clampCalories` on manual
  overrides. Four tests asserted 1,350 and were rewritten, each saying so.
  Cost: an unspecified-sex user on an aggressive deficit sees a slightly higher
  floor than strictly necessary. That is the correct direction to err.
- **The onboarding step pointer is persisted, the answers already were.** The
  reload symptom was never data loss — `last_step` simply did not exist, so
  there was nothing to resume to and the flow restarted at Welcome with the
  answers intact but invisible.
- **Continue is never disabled.** A disabled primary CTA cannot explain itself;
  the blocked state now names the offending field. This is the general rule for
  this codebase going forward, not a one-screen patch.
- **Unit toggles convert, never reinterpret.** kg↔lb and cm↔ft/in carry the
  typed value across. Reinterpreting the digits silently rewrote the user's
  body weight and fed it into BMR.
- **Render tests exist now** (`src/__tests__/render/`, a second jest project on
  react-test-renderer + jest-expo). `@testing-library/react-native` v14 does
  not wire up against React Native 0.85 — its `test-renderer` peer never
  receives a host config — so the tests query the tree by props instead of
  using RNTL queries. Reanimated and worklets are stubbed in `__mocks__/`.

## Onboarding follow-ups (2026-08-08)

- **Height and weight are REQUIRED; nothing in the calorie-derivation path
  substitutes a median.** `DEFAULT_HEIGHT_CM` / `DEFAULT_WEIGHT_KG` are
  deleted. They fed Mifflin–St Jeor directly, so a skipped field produced a
  personal calorie target computed from body data the user never gave. Enforced
  client-side with per-field reasons and server-side with bounds (100–250 cm,
  30–300 kg) applied AFTER unit conversion — the server rejects rather than
  defaults. Cost: a user who does not want to share these cannot finish
  onboarding. That is the correct trade against inventing them.
- **Unspecified sex resolves to the higher (1,500 kcal) floor** — recorded in
  the 2026-08-08 entry above; restated here because it is one of the three
  decisions this run was asked to log.
- **Every build identifies itself.** The server reads Go's own VCS stamping
  (`debug.ReadBuildInfo`) — no ldflags, nothing to forget — and reports the git
  SHA, commit time and dirty flag in its first startup log line and from
  `GET /health`. The app stamps the same SHA into `expo.extra` via
  `app.config.js` (EAS_BUILD_GIT_COMMIT_HASH on a cloud build, `git rev-parse`
  locally), so debug reports stop carrying `gitSha: null`. `app.json` stays the
  source of truth for every static field and a test asserts the dynamic config
  preserves all of them. This exists because a three-day-old `lumoserver` from
  a scratchpad served :8080 on 2026-08-08 while looking perfectly healthy.
- **"No onboarding record" and "the status request failed" are different
  answers.** `resolvePostAuth` (pure, tested) decides: a server yes/no is
  definitive, a failed check falls back to local evidence and says so in a
  toast. Conflating them re-onboarded existing users on a network hiccup.
- **Input units and the raw ft/in text are persisted** as display state only.
  They are never sent — the payload is always canonical cm/kg — but the form
  now redraws exactly as the user left it instead of recomputing digits.

## TestFlight test-mode configuration (2026-08-09)

- **A distributable build refuses to start unconfigured.** `isDevBuild()` is
  `__DEV__`, which is already false in TestFlight, so the mock-data shims were
  correctly off — but Clerk and RevenueCat gated on KEY ABSENCE, not on build
  type, so a TestFlight build with a missing key shipped an app with no auth
  and no purchase path that looked like it worked. `requiredEnv.ts` is now the
  single source of truth, enforced on screen (naming each variable) and at
  build time via `eas-build-pre-install`.
- **`preview` could never have reached TestFlight.** It is
  `distribution: "internal"` — ad-hoc/enterprise signing, which App Store
  Connect rejects. The new `testflight` profile is store distribution with
  debug capture on; a store profile may set env vars freely.
- **The debug-gating invariant changed deliberately.** "No store-distributed
  profile may enable capture" made the required configuration impossible once
  TestFlight was the target. The property that matters — the PUBLIC App Store
  profile carries no capture flag — is unchanged and still asserted; capture
  profiles are now explicitly allow-listed and disclosed in tester notes
  (2.3.1).
- **Sandbox durations need no special handling.** Entitlement checks compare
  the real `expires_at` timestamp, so Apple's accelerated sandbox renewals
  (1 month → 5 min) and TestFlight's flat 24 h renewals both work unmodified.
  There is deliberately no client-side purchase timeout — sandbox purchases
  routinely take 15+ seconds.
- **Preflight refuses to let a build be spent on a broken configuration**, and
  a check that cannot run says so rather than passing quietly.

## Live database, and analytics consent (2026-08-09)

- **The live Supabase database was nine migrations behind, with no bookkeeping
  at all.** It held exactly the repo's schema as of `20260713000001` and no
  `schema_migrations` table, so `migrate.sh` had no idea what was applied.
  Proven, not assumed: a local database built from only the first six
  migrations produced byte-identical column fingerprints for all 29 tables and
  the same 28 RLS policies. All nine pending migrations are now applied and the
  table is baselined with the real checksums, so `./deploy/migrate.sh verify`
  is meaningful from here on. **`debug_reports` had never existed in
  production** — the capture system the testing fortnight depends on could not
  have stored a single report.
- **`migrate.sh` created its own bookkeeping table without RLS.** On Supabase
  every `public` table is served through PostgREST, so it was writable with the
  anon key — and a forged version row makes `apply` silently SKIP a migration.
  Fixed at the source, not just in the live database.
- **Analytics is opt-in, not opt-out** — this closes the open owner decision at
  `FINAL_AUDIT.md` 5.1.1(ii). `analyticsEnabled` now defaults to false and
  nothing is collected until the user answers. The ask is folded into the
  existing AI-partner disclosure rather than becoming an eleventh onboarding
  screen: one dialog, plain language, covering both. Settings → Privacy still
  separates them, so accepting is not all-or-nothing.
- **Consent is cleared on sign-out.** While analytics was opt-out, deliberately
  preserving the key was the safe direction — it could only carry a refusal.
  Opt-in inverts that: the key can now hold a grant, and carrying that to the
  next account on the device would collect from someone never asked.
- **The no-PII promise is enforced at runtime.** It was a comment and a
  TypeScript type, and types are erased before anything ships; the debug path
  beside it was aggressively redacted while the analytics path had no guard at
  all. Values must now be short scalar tags — anything with a space or an `@`
  is dropped, credentials are redacted with the debug system's own rules.
- **Analytics still does not use the offline queue, deliberately.** The queue
  replays one mutation per POST (analytics needs batches of 50), toasts the
  user when it discards (a lie about their data), blocks head-of-line behind
  real meals and workouts, re-throws permanent 4xx into callers that must never
  throw, and has no purge-by-kind for an opt-out. It keeps its own buffer,
  flushed immediately after the queue from the same place.
- **A permanently rejected batch is now dropped and logged.** It used to be
  re-sent forever, and because a flush fires whenever the buffer hits 20, every
  later event issued another doomed POST against the shared write budget. A
  failed send is silent to the user and never silent in the logs.

## Design-file UI pass (2026-09-08)

A style-only pass against the Claude Design project `Lume App.dc.html` (project
`f00a75f6-b1d9-45d0-9c80-0e2e57feb7a6`: a shell plus `SummaryScreen`,
`FoodScreen`, `GymScreen`, `ProfileScreen`). Brief: restyle what the design
covers, leave what it does not completely alone, and log — rather than make —
any call that would change architecture.

- **The design implies ZERO token changes, and this was verified, not assumed.**
  The design system bound to that project (`_ds/lume-design-system-0254adac-…/`)
  is the bundle this repo generated from `src/lib/design/tokens.ts` and pushed
  in the 2026-08-09 tokens-only sync. Its `_ds_bundle.css` and our
  `.design-sync/tokens-pkg/tokens.css` share one SHA-256
  (`1fe452d98f92487ffc70517649f1a510a4aa546d4d798cc5a2ce4bf4067d21f6`). Every
  colour, space, radius, shadow and duration the design uses already exists here
  with the same value. **`tokens.ts` is therefore untouched by this pass** — the
  new look comes entirely from *which* tokens a surface picks, not from new
  ones. That also means `designTokensCssParity.test.ts` cannot regress here.
- **The visual delta is a surface-selection change**, applied consistently:
  screen background `surface.background` (white) → `surface.backgroundAlt`;
  cards `surface.card` + `radius.lg` + no shadow → `surface.cardElevated` +
  `radius.xl` + `shadow.sm`; a bordered `NavBar` → a floating blurred header
  strip with the title as an uppercase eyebrow + `title1` inside the scroll;
  segmented controls from black-selected to white-selected + `shadow.sm`;
  card headers gain a category-accent glyph and a trailing chevron.
- **Variants are additive and opt-in, because "leave uncovered screens
  untouched" outranks tidiness.** `Screen`, `Card` and `SegmentedField` are each
  imported by screens the design does not cover (`onboarding/measurements.tsx`
  uses `SegmentedField`; `gym/freeze.tsx` and `food/history.tsx` use `Card`;
  `gym/streak.tsx` and `dashboard/plan.tsx` use `Screen`). Changing a default
  would restyle those by side effect. So each gains an **optional** prop whose
  omitted value reproduces today's rendering exactly, and only covered screens
  opt in. `SettingsList` is the one exception restyled in place: every one of its
  six importers is a covered screen.
- **Interpretation of the brief's "no prop-interface changes" against its
  "component visual variants" allowance:** an *additive optional* prop is the
  only way to express a variant without forking the component, and it changes no
  existing caller's behaviour. Anything that would alter or remove an existing
  prop was treated as out of scope.

### NEEDS ARCHITECTURE DECISION

**Status 2026-09-08: items 1-6 were approved by the owner and are now DONE (see
the "Architecture pass" section at the end of this file). Item 7 remains
deferred.** The original text of each is kept below as the record of what was
asked and why it was out of scope for a style pass.

Each of these is required to match the design faithfully, and each is a
structural change the style brief excludes. Nothing below was implemented; the
screens involved keep their current structure and were restyled only within it.

1. **The floating tab bar, and Profile leaving the tab bar.** The design has a
   floating glass pill with three tabs (Summary / Food / Gym) plus a separate
   62pt black `+` that opens a "Log gym session / Log food" menu, and reaches
   Profile from an avatar button on Summary. We ship `NativeTabs` with four
   tabs. Rebuilding it means `Tabs` + a custom `tabBar`, moving
   `(tabs)/profile.tsx` onto the root stack, and hand-rolling the clearance that
   `NativeTabs` provides free. That is navigation structure. **Not done.**
2. **Four Summary detail views.** The design pushes one detail layout
   (kicker → 14-day hero → 7-day secondary → breakdown) for energy, week,
   training and macros. We have `energy.tsx` and `dashboard/nutrition.tsx` and
   no route for the other two. Adding routes is structure. **Not done** — the
   two existing detail screens were restyled.
3. **A date switcher on Food.** The design browses any past day. Our food store
   holds today only (`hooks.ts` `hydrateFoodLog`) and every write stamps today
   (`mappers.ts`, `quick-add.tsx`, `scan.ts`). Making reads date-aware is a data-
   flow change. **Not done.**
4. **One unified food-detail sheet.** The design has a single detail sheet for a
   search result, a barcode hit, a saved dish and a logged row. We had
   `food/serving.tsx`, `food/barcode-confirm.tsx`, `food/[meal].tsx` and
   `FoodItemEditSheet`. **DONE (2026-09-08)** — all four are deleted and replaced
   by `food/detail.tsx` plus the `lib/food/detailSubject` store (a store, not
   route params: a food name and its macros are personal data). One capability
   changed rather than moved: the meal-level "Delete meal" button is gone. It
   lived only on `food/[meal].tsx`, which nothing in the app linked to, and it is
   meal-level where the new sheet is item-level; deleting each item is reachable
   by swipe on the food tab. Pinned by `src/__tests__/foodDetail.test.ts`.
5. **Two routes the design has and we do not**: a month calendar day-picker on
   Food, and a full-screen muscle-focus view on Gym. **Not done.**
6. **The Profile root.** The design's Profile *is* the settings list; we split
   identity+streak (`(tabs)/profile.tsx`) from the list (`profile/settings.tsx`).
   Merging them removes a route. **Not done** — both were restyled.
7. **The 3D muscle body** (`body3d.js`) needs three.js, a new dependency, and
   there is no front/back or per-mesh data behind it. Out of scope on two counts.
   **Not done**; `MuscleChart` was restyled as-is.

### Design elements with no data behind them

The standing no-fabricated-data rule decides these, not the design file. Each
appears in the prototype driven by a literal, and each is **left un-built**
rather than invented: steps (the native module is a no-op and there is no
backend column), a daily burn target, subscription price / payment method /
usage bars, the scan-accuracy trend sentence and corrections list, exercise form
guides, per-session calorie estimates, and template superset/tempo/RPE/notes
fields. Restyling never introduced a value that does not trace to a store or an
API. Full list in `UI_PASS_GAPS.md`.

## Architecture pass (2026-09-08) — items 1-6 DONE, item 7 still deferred

The owner approved six of the seven items logged under NEEDS ARCHITECTURE
DECISION during the style pass. All six are implemented and on `main`, one commit
each. Item 7 (the 3D muscle body) was explicitly excluded and was not started.

1. **Floating tab bar, Profile off the tabs — DONE** (`95443e8`). `NativeTabs` →
   the JS `Tabs` navigator with a custom `tabBar`. We gave up the free iOS 26
   Liquid Glass capsule, minimize-on-scroll and automatic scroll insets, and took
   over the react-navigation press contract by hand — so the bar now emits
   `tabPress` (honouring `preventDefault`) and `tabLongPress` itself, which is
   what scroll-to-top and pop-to-top hang off. Profile moved from
   `(tabs)/profile.tsx` to `profile/index.tsx` on the root stack, because `Tabs`
   auto-injects every file under `(tabs)/` as a tab and moving the file out is
   the mechanism, not a tidy-up. `TAB_BAR_CLEARANCE` replaces the inset
   NativeTabs used to give us. The Food FAB was removed: it opened `/food/add`,
   exactly where the new "+" menu's "Log food" row goes, and the two shared a
   corner.
2. **Four Summary detail views — DONE** (`a65af30`). `dashboard/nutrition.tsx`
   already WAS the macros detail, so the two genuinely missing views were week and
   training; building a second macros screen would have duplicated one. All four
   now share the kicker → 14-day hero → 7-day secondary → breakdown layout.
   Fourteen real server days come from two `api.energy.getWeek(end)` calls; a day
   the server could not compute renders as a gap, never a zero.
3. **Date-aware food log — DONE** (`d9da1e1`). `byDate` keyed by ISO date,
   `selectedDate` for the day on screen, `meals` kept as a mirror of the selected
   day so every existing reader still means what it meant. Item mutations address
   a row on ANY cached day, so a scan started on Tuesday still resolves after the
   user swipes to Wednesday. `logInputFromItem` now REQUIRES a date, which fixed
   a real bug beyond the feature: the offline queue replays the body it captured,
   so a write queued on Monday and flushed on Tuesday used to land on Tuesday.
4. **One food-detail sheet — DONE** (`d3ffe78`), with a correction (`97877cc`).
   Five modes (search, barcode, saved, logged, review) replace four screens. The
   subject travels in a small store, not route params, because a food name and
   its macros are personal data. **Correction:** the item 4 commit claimed
   `/food/[meal]` was unreachable; it was not — `dashboard/nutrition.tsx:110`
   pushed it via a template literal that the caller grep missed. Its meal-wide
   delete was therefore a live capability, and it is restored as a long press on
   the meal header. That long press is undiscoverable and is flagged for a human.
5. **Two new routes — DONE** (`0f5dea9`). `/food/calendar` is a month day-picker
   over the item 3 store, dotted from the user's own logged days (a failed fetch
   draws no dots — a dot is a claim). `/gym/muscles` is layout and routing only:
   it renders the real `muscle_volume_map` and is labelled "Last 30 days", which
   is the server's own patterns window, NOT the design's "Last 7 days". No
   front/back split and no per-muscle exercise lists, because no response carries
   them.
6. **Profile root merged with the settings list — DONE** (`36be0d6`). One screen,
   `profile/settings.tsx` deleted. Every group, row, label, handler and t() call
   site survives — verified by diffing the rows out of both files.

**Item 7 (3D muscle body) remains deferred.** It needs three.js, a new
dependency, and there is no front/back or per-mesh data behind it.

### New things a human should decide

- **Discoverability of the meal-wide delete** (see item 4 above). A long press
  with an accessibility hint preserves the capability but not its findability.
- **~200 lines of chart chrome are duplicated** across the four Summary detail
  routes. The change that built them had no component file in its allow-list, so
  each copy carries a `ponytail:` comment naming
  `src/components/display/DetailChart.tsx` as the extraction target.
- **`useLoggedDays()` fetches the entire food-log history unpaginated** to draw
  the week-strip and calendar dots. Fine at a year of logging; the fix if it ever
  is not is a `/api/food/days` endpoint returning only the dates, which is a
  backend change and therefore out of scope here.
- **Writes now target the day on screen.** Logging while browsing a past day
  lands on that day. That is what an explicit target date means, but it is a
  behaviour change worth a product opinion.

## Cleanup pass (2026-09-08) — the five human-call items, decided

The owner ruled on all five items the architecture pass raised. Three needed no
code, two were built. **None of the five is open any more; do not re-litigate
them from the older list above.**

**Decided with no code change:**

- **The meal-wide delete stays a long press.** Discoverability was weighed and
  accepted; the accessibility hint is the mitigation. Do not add a second
  visible control to that row.
- **A food write targets the day on screen, not today.** Confirmed as correct:
  that is what an explicit target date means. `selectedFoodDate()` stays the
  source for every direct-API food write.
- **`dashboard/nutrition.tsx`'s meal rows pushing the food tab is accepted.**
  The per-meal route is not coming back.

### Chart chrome extracted to one component

`src/components/display/DetailChart.tsx` now owns the Summary detail chrome —
`Plot`, `Axis`, `ChartHeader`, `KickerTitle`, `StatLine`, `BreakdownRow`,
`heroLabels`, and the `HERO_H` / `SEC_H` / `GUTTER` geometry. All four detail
routes (`/energy`, `/dashboard/week`, `/dashboard/training`,
`/dashboard/nutrition`) import it; 866 lines of duplication came out of them.

- **It was a pure move, not a redesign.** The four copies were byte-identical
  once comments were stripped (the only differences were `RANGE_DAYS`, a
  training binding, and `HERO_H`, which macros does not use) — so nothing needed
  a variant prop and nothing was dropped. What differs between the four is what
  they FEED the chrome: columns, ceilings, axis labels, empty states and
  footnotes all stay in the route, because that is the binding.
- **Proof it changed nothing:** `detailChrome.render.test.tsx` mounts all four
  screens and snapshots the whole host tree. The snapshots were written from the
  PRE-extraction sources and still pass byte-for-byte — every View, style object
  and accessibility label survived. Re-record them only for a deliberate visual
  change.
- **`signed()` was deliberately left duplicated** in `energy.tsx` and
  `week.tsx`. It formats a number, it is not chrome, and hosting it in a chart
  component would put number formatting in the wrong layer.
- **`Legend` stays in `energy.tsx`.** One caller is not duplication.
- `summaryDetails.test.ts` now fails if any route redeclares a chrome component,
  so a fifth copy cannot start.

### GET /api/food/days replaces the whole-history fetch

`useLoggedDays()` used to call `GET /api/food/logs` with no date — which returns
EVERY row the user has ever logged, macros and `scan_results` blob included —
and read the `date` off each one to decide which days get a dot. There is now a
real endpoint that returns the dates.

- **Contract:** `GET /api/food/days` → `{data: ["2026-09-01", ...]}`. Distinct,
  sorted oldest-first, scoped to the authenticated user. Optional `from`/`to`
  bound the window inclusively; a malformed date or `from > to` is a **400**,
  never a silently-ignored filter. No rows is `[]`, never `null` — the client
  builds a `Set` from it directly.
- **A bare array of dates is the whole response** because membership is all the
  UI needs: `WeekStrip` and `/food/calendar` only ever ask `loggedDays.has(iso)`.
- **No status filter, deliberately.** An `analyzing`/`ready`/`failed` scan row
  still marks its day, because the client this replaced counted it too.
  Filtering to `confirmed` would silently remove dots that are on screen today.
  Pinned by a test so it stays a decision rather than drifting.
- **Ownership is proved against real Postgres**, not only the fake:
  `tests/food/days_pg_test.go` runs the actual SQL, and was checked by removing
  `user_id = $1` and watching it fail with another user's dates in the result.
- **No migration needed** — `food_logs_user_date_idx (user_id, date)` from the
  initial schema already covers `SELECT DISTINCT date WHERE user_id`.
- `api.foodLogs.list()` keeps its optional `date`, because the backend route
  genuinely supports the unfiltered form; what changed is that no product code
  calls it that way any more, and `foodDates.test.ts` fails if one starts.
- The hook still fetches the full (now tiny) date set once per mount rather than
  a visible window. Passing `from`/`to` would mean refetching whenever the week
  or month moves, which is a behaviour change nobody asked for; the parameters
  exist and are tested for when a caller wants them.

## Verification pass (2026-09-10) — the running app against the design

A new pass, not a continuation of the three before it: every covered screen was
run on the iPhone 17 Pro simulator (against a read-only verification stub for
success states) and compared with the design's artboards, rendered locally at
402×874. Full per-screen results are in `VERIFICATION_REPORT.md`.

Six pure-style mismatches were fixed inline, one commit each: the labelled back
pill on four screens, clipped date-axis labels, clipped schedule day names, the
TODAY eyebrow on Summary/Food, the meal header sitting outside its card, and the
untinted settings glyphs. Everything below needs a structural change, so none of
it was built.

### NEEDS ARCHITECTURE DECISION — surfaced during verification (2026-09-10)

Numbered V1–V17 so they are never confused with the original seven (1–6 done,
7 — the 3D body — still deferred).

- **V1. Sheet header convention is mirrored.** **DONE 2026-09-11 (`8815bfa`):
  an opt-in `leading` SheetContent variant on the seven covered sheets, save
  moved to a bottom pill; `gym/freeze` keeps the standard header.** The design puts the sheet title
  on the left and × on the right, with saving done by a bottom pill ("Save
  changes"). `SheetContent` puts × left, the title centred and a ✓ Done right —
  and the right slot carries the save action on every create/edit sheet. It is
  shared by eight sheets, one of them parked (`gym/freeze`). Matching needs a
  variant plus moving the save affordance.
- **V2. No avatar on Food and Gym.** **DONE 2026-09-11 (`a7f0d00`): one shared
  `ProfileAvatarButton` on Summary, Food and Gym.** The design has the profile avatar top-right
  on all three tabs; the app only on Summary. Two new navigation entry points.
- **V3. Food's date header and week strip.** Design: one full-date eyebrow with
  a ⌄ that opens the calendar, ‹ › flanking a strip of plain day numbers.
  App: a separate "SEPTEMBER 2026 ⌄" row with the arrows on the right, and a
  white chip per day. Restructures `WeekStrip` and the calendar's entry point.
- **V4. Food's Calories card has no goal.** Design: "800 kcal left today", a
  progress bar, "1,300 eaten · goal 2,100 kcal", and four macro columns with
  mini bars, Fibre included. The Food screen reads no goal and items carry no
  fibre, so this needs data wiring, not styling.
- **V5. Add sheet composition.** Design: a 2×2 grid (Search foods, Scan food
  covering photo *and* label, Barcode, My dishes) plus a full-width Quick add,
  titled "Add to breakfast". App: 2×3 with Scan Label, Saved foods and My Meals
  as separate routes, titled "Add meal". A route merge.
- **V6. The food detail sheet in logged mode.** **DONE 2026-09-11 (`b32607f`):
  presets scaled from the row's own per-gram values, read-only macros behind
  "Edit values manually", and a meal switch sent as `meal_type` in the PATCH;
  no Fibre and no thumbnail (no data for either).** Design: a thumbnail header,
  serving-size presets with an edit chip, a read-only macro grid with Fibre, a
  meal segmented control, a "Save changes" pill and "Remove from log". App: free
  text fields for every value. A behaviour change, not a restyle.
- **V7. The Gym calendar is not a month grid.** **DONE 2026-09-11 (`7cb0ae9`):
  a date-keyed month grid built from `listSessions({from,to})`, with paging,
  minute-based intensity, freeze days and "N sessions · Hh Mm"; loading and
  errors never read as "0 sessions".** Design: dated cells, month
  paging, intensity shading with a Less/More legend, "5 sessions · 4h 21m".
  App: an index-keyed 30-cell heatmap with checkmarks and a categorical legend
  (the UI pass kept "same props, same index-keyed model"). Needs date-keyed data.
- **V8. Gym's streak and lower half.** Design: a one-line streak pill
  ("13 day streak · 23 sessions · 2 freezes") and a "My schedule" card showing
  the next three days. App: a taller three-stat card, a "Your gym habits" card, a
  second "Log gym session" pill and a TRAINING settings list. An IA change.
- **V9. Schedule page shape.** Design: a Monday-first week with a "My workouts"
  section on the same page. App: Sunday-first (the API's 0–6 order) and workouts
  on their own screen, whose "+" is a bare glyph rather than a glass circle (the
  `GlassIconButton` export the UI pass flagged).
- **V10. Muscle-focus header and values.** Design: a compact inline header
  (back + "Muscle focus" + "Last 7 days · 21,898 kg lifted"), a Front/Back
  toggle, two-line "10 sets / 5.9k kg" values. App: the standard floating
  eyebrow + title and volume only — no response carries set counts. (The 3D
  stage is item 7.)
- **V11. Profile root content.** App shows an avatar, a streak card and a stat
  row above ACCOUNT, and Restore Purchases third; the design goes straight to
  ACCOUNT, puts Restore last and gives rows trailing values (Pro, Lume, 92%,
  3 new, Metric, 1). Removing real content and sourcing those values.
- **V12. Settings chip fill.** The design fills each tinted chip with a 14% wash
  of its accent. `tokens.ts` forbids accent on surfaces, so the verification fix
  tinted the glyph only. Relax the rule for chips, or accept glyph-only.
- **V13. Subscription hero.** Design: a purple→blue gradient hero with price,
  renewal and payment, usage bars, and plan / payment / billing rows. App: a
  plain card. A gradient is a new surface language (and likely a dependency);
  the data is absent (already in `UI_PASS_GAPS.md`).
- **V14. Account card.** Design: email plus three stats (Member since, Days
  logged, Plan) inside the card, and a Sign-in method row. App: avatar + name,
  email as its own row. Data sourcing.
- **V15. Scan accuracy hero.** Design: a ring with a trend line, an "Avg kcal
  off" tile and a recent-corrections list. App: a bar hero and a "% of your
  scans" tile. The trend and list have no source (documented); the ring is a
  component change.
- **V16. Summary's card set and order.** **DONE 2026-09-11 (`b16cfdd`): Energy
  balance → This week → Workouts → Macros, from one week read plus
  `useGymRange(7)`; Steps omitted, Fibre "Not tracked", and the one-tap gym
  card kept (a logged conflict, below).** Design: Energy balance → This week →
  Steps → Workouts → Macros (bars, Fibre, no ring). App: gym status →
  Nutrition (ring + three bars) → Energy balance → This week → Workouts →
  Today's plan. Reordering home and dropping or adding cards is a product call.
- **V17. Search on the Food log.** The app has a search field on the log itself;
  the design searches only inside the add flow. An IA change.

### Data defect surfaced during verification (not a design item)

- **D1. Muscle focus can list a muscle twice with real data.** **DONE
  2026-09-11 (`61a7660`): the premise was wrong (the seed is all lowercase; the
  capitalised values were Category labels and stub data), but the invariant is
  now enforced at the source: a migration lowercases existing rows and adds
  CHECK constraints, and the seed upsert rewrites drifted muscles.** The exercise
  library mixes cases — `"Back"`/`"back"`, `"Chest"`/`"chest"`, plus `"Legs"`
  — and `muscle_volume_map` keys come straight from `muscle_group_primary`.
  `gym/muscles.tsx` merges its lowercase `MUSCLE_GROUPS` with the map's keys in
  a `Set`, so "Back" (with volume) and "back" (an em-dash row) both render.
  Fix by normalising keys (backend `lower()` or a client case-fold); that is
  data handling, so it was not changed in a style pass.

## Structural pass (2026-09-11) — D1, V1, V2, V6, V7, V16 DONE

Built D1 → V7 → V2 → V1 → V16 → V6 on `main`, one commit each. Captures, the
data-gap list and test counts are in `STRUCTURAL_PASS_REPORT.md`. V3–V5,
V8–V15, V17, item 7 and the 23 parked screens were not touched.

Decisions taken during the pass (conservative defaults, all reversible):

- **V16 fetch strategy.** One `GET /api/energy-balance/week` (`useEnergyWeek`)
  feeds both Energy balance (today's row) and This week, replacing Summary's
  separate `getBalance` read. Workouts reads `useGymRange(7)`. No new endpoint,
  so no backend change.
- **V16 omissions.** Steps is omitted (the HealthKit seam is a no-op). There is
  no burn target: the inner ring is a bare track and Burned reads "No burn
  target set". Workouts shows sessions and minutes trained, never "of 5
  sessions" or gym kcal. Fibre is listed as "Not tracked · target X g": the
  server has a fibre column, but the app never sends one.
- **V16 conflict: the one-tap gym log.** The design drops the gym status card,
  but it is the app's only one-tap gym log, so it stays on Summary below Macros
  (pinned by `summaryNoFabrication.test.ts`).
- **V6 presets.** A logged row has no catalog behind it, so its presets are ½×,
  1×, 1½× and 2× the logged weight, scaled from the row's own per-gram values. A
  row with no weight (a kcal-only quick add) gets no presets. As in the design,
  picking a preset discards manual overrides.
- **V6 meal write.** `PATCH /api/food/logs/{id}` already validated `meal_type`
  behind `GetLogOwner`; the app now sends it (its capitalised slot name, which
  the server accepts case-insensitively). One PATCH carries both the edit and
  the move. New tests: fake-store (move, unknown meal, another user's row) and
  real Postgres through the handler.
- **V7.** The dev-seed calendar is gone in both builds. The grid draws only
  server sessions plus the local echo of today's log.

Human calls, not decided here:

1. The log-session sheet's 0.6 detent puts its new bottom pill below the fold.
   The fix is the sheet options in `_layout.tsx`, which this pass left alone.
2. `gym/freeze` defaults to offset 1 (tomorrow) while the server freezes today.
   This mismatch is pre-existing, and the sheet is parked.
3. One session POST (today, 60 min) hit the stub at the first simulator launch
   of the V7 check. Replay never re-dates and log-session posts only on Done,
   and a clean launch wrote nothing. Unexplained but bounded; worth checking the
   persisted offline queue on a real device.
4. The local gym store defaults `durationMin` to 60 for quick-log history. This
   is pre-existing.
5. Offline-queue bodies (food names, macros) persist in SecureStore/Keychain.
   Worth checking that a long offline backlog stays inside its size limits.
6. Fibre: wire it end to end, or keep "Not tracked".
7. Should the Summary gym card go (as V16's design has it) once another one-tap
   log exists?
8. Not checked on device: the Mac was locked, so the simulator took no taps.
   That leaves V1 keyboard avoidance, the V7 tap-to-log and the V6 sheet
   unexercised; the simulator integration also needs `sudo xcode-select -s
   /Applications/Xcode.app/Contents/Developer`.
9. Summary's header streak reads the store through `useDashboard()`, and only
   `useGym` hydrates the store from the server. In the dev build Summary showed
   the mock 13 while the server said 2 (the Gym tab showed 2). The source is the
   same as before V16. A release build seeds 0, so it probably reads 0 until the
   Gym tab hydrates it. Worth confirming.

### Resolved — follow-up pass (2026-09-12)

All nine were decided by the owner and built or answered on `main`, one commit
each. Detail, captures and test counts are in `FOLLOWUP_PASS_REPORT.md`.

1. **Fixed** (`7c8b804`). `gym/log-session` sizes to its content
   (`sheetAllowedDetents: 'fitToContents'`, the rule food/add already used), so
   V1's pill is on screen at rest. Only that screen's entry changed; every other
   sheet passes its own detents, and all were re-checked.
2. **Explained, no fix needed** (`10c91ac`). Not a phantom: the offline queue
   replaying a log whose POST had failed. Reproduced on the simulator — stub
   down, log a session, restart the stub, cold launch, and the first request is
   `POST /api/gym/sessions {"date":"2026-09-12","duration_minutes":60}`.
   `_layout.tsx` flushes on every launch and foreground, and a queued write keeps
   the body it was created with; the "60" came from the log-session slider's old
   default (fixed in 4). It never recurred because the flush emptied the queue.
   The queue is behaving correctly, so nothing was changed there; the behaviour
   is now pinned by `coldStartReplay.test.ts`.
3. **Fixed** (`5a114aa`). The freeze sheet applies to today. The endpoint takes
   no date and always sets `last_freeze_date = today`, so the old default
   (tomorrow) and the `offset` param from the parked streak screen both wrote a
   local freeze the server never had. The params are ignored; the sheet keeps its
   parked styling.
4. **Fixed** (`d2a9fa7`). Nothing asserts a duration or an effort that was not
   logged. This was not cosmetic: the backend turns a duration into burned
   calories, so the fabricated 60 minutes also fabricated ~350 kcal of exercise
   burn in the energy balance. `durationMin`/`effort` are `number | null`, null
   from the one-tap log and from the mapper (the server has no effort column),
   and the slider starts on its own "Not set".
5. **Audited, targeted fix** (`5a114aa`..`2e89cbe`, queue changes in the item-5
   commit). MEASURED: a queued food write is ~286 bytes and a gym write ~369, so
   10 queued writes are ~3.1KB, 50 ~15KB, 100 ~31KB. The "~2KB" the queue's
   comment quoted was Expo's OLD Android warning; expo-secure-store 56.0.4
   validates no size on either platform and an iOS Keychain item holds tens of KB.
   So no cap and no compaction — a realistic backlog fits. The REAL hazard was
   different and is fixed: `setItem` swallowed every error, so a Keychain refusal
   (locked device during a background flush, storage full, a key invalidated by a
   reinstall) looked like a successful save and the queue vanished at the next
   launch. It now reports failure, warns once and tells the user.
6. **Built** (`2e89cbe`). Fibre is wired end to end, and honest where a source
   has none. Open Food Facts carries `fiber_100g` for some products only; USDA
   carries nutrient 1079 when measured; both now come through as **null** instead
   of a confident 0, while a measured 0 survives as 0. Gemini's scan prompt asks
   for fibre but instructs "use 0 for unknown", so its 0 is ambiguous and is not
   treated as authoritative. Items carry an optional `fibre`, written, read back,
   rescaled with the serving and shown on the detail sheet when present; Summary
   shows the day's real total and keeps "Not tracked" only when nothing logged
   that day knows its fibre.
   **Known limit:** `food_logs.fibre` is a plain number server-side, so a stored
   0 cannot be told apart from "never recorded" — the app treats only a positive
   value as known, which means a genuine 0 g food reads as unknown. Making the
   column nullable is the fix; not done tonight because it is a schema migration
   affecting existing rows.
7. **Not removed — the condition failed** (`f3fdd0c`). Summary's gym card stays.
   The Gym tab's button pushes `/gym/log-session`, so logging there costs two
   taps and a form; `logGymSession()` is called directly only by Summary (plus
   the sheet's own save and a finished scheduled workout). Removing the card
   would delete the app's only one-tap log. A tripwire test fails if the Gym tab
   ever gains a direct log, which is when this should be revisited.
8. **Done, with one honest gap** (`ac766b1`). V7 and V6 were exercised with real
   taps on the simulator and are confirmed; V1's keyboard avoidance was NOT
   verified, because the background accessibility tools focus a field without
   dispatching a touch, so iOS never raises the software keyboard. The native
   simulator integration stayed unavailable despite `xcode-select` being correct.
9. **Confirmed, still open by choice.** Reproduced on device and worse than
   "briefly stale": after a cold launch Summary shows the seeded streak (13 in
   dev, 0 in release) and stays there until the Gym tab runs `useGym`. Left
   unfixed — the owner scoped it out of this pass. The same shape applies to
   Summary's macros, which only become real once the Food tab has hydrated the
   store.

New gaps this pass surfaced (not decided):

- `food_logs.fibre` should be nullable, so "no figure" stops being 0 (see 6).
- Summary depends on other tabs to hydrate the store (streak, macros). Fixing it
  means Summary owning its own reads, which is a V-item-sized change.

## Hydration and keyboard pass (2026-09-12)

Two tasks. One fixed, one still blocked by tooling and said so rather than faked.

**Task 1 — Summary's stale hydration. FIXED (`0fa3a18`).**
Summary reads the gym store (streak) and food store (macros), which the Gym and
Food tabs own, and `useDashboard`'s `isLoading` was a 600ms cosmetic timer
(`useInitialLoad`) with no fetch behind it — the only real read was
pull-to-refresh. A cold launch that stayed on Summary therefore showed the
SEEDED streak and macros as current, indefinitely (13 days in dev, 0 in
release). `useDashboard` now uses `useHydration(hydrateDashboard)` — the same
path every other tab uses — with `allSettled` over the food, gym and profile
reads. `useInitialLoad` had no other caller and was deleted. The streak line and
the macro rows render skeletons while the read is in flight, so no seeded value
is ever presented as current.

- **No cache/staleness layer was added**, deliberately: `useHydration` has none
  for any screen, so visiting Gym or Food afterwards refetches exactly as it did
  before. Adding one belongs in `useHydration` for every caller, not bolted onto
  Summary.
- Verified on a genuinely cold launch without leaving Summary: skeletons first,
  then "Current streak 2 days" and Macros P 60 / C 128 / F 20 / Fibre 11 — the
  server's two rows, not the seed's 104 / 135 / 38.

**Task 2 — V1 keyboard avoidance. STILL UNVERIFIED**, with a new and more
specific blocker than last pass. Every available input path was tried:

1. The native simulator integration still reports "Xcode is installed but not
   selected" although `xcode-select -p` is correct and Xcode 26.6 is present. It
   caches that at process start and cannot be restarted from here.
2. The full-screen control approval card was raised three times and timed out
   unanswered each time, so display-scope (real mouse) input never unlocked.
3. `osascript`/System Events clicking worked for exactly one call, then began
   failing with "osascript is not allowed assistive access (-25211)" — the first
   call triggered a macOS TCC prompt that was never answered, which denied it.
4. The background tools' raw-input path (drag) does not focus a text field; one
   attempt mis-targeted and logged a gym session by accident.
5. With the Simulator's hardware keyboard toggled OFF, focusing the field through
   the accessibility API still does not raise the software keyboard — AX focus
   sets a selection range, it does not make the field first responder the way a
   touch does.

So the keyboard never appears, and `KeyboardAvoidingView` cannot be exercised.
What IS known: the sheet sizes to its content and the pill is on screen at rest,
and the code wraps the body in `KeyboardAvoidingView` (`behavior="padding"`)
around a `ScrollView` whose last child is the pill. Whether the keyboard
actually clears the pill and the fields is still untested, on both
`gym/log-session` and `food/detail`.

New gap this pass surfaced (not decided):

- **A failed read falls back to the seed, silently.** `useHydration` swallows
  errors by design ("the mock-seeded store IS the offline experience"), so when
  the reads time out, Summary drops `isLoading` and renders whatever the store
  holds — in a dev build that is mock macros (104/135/38) presented as today's
  food; in a release build it is empty. Observed directly while slowing the stub
  past the client timeout in `api.ts`. The loading state is now honest; the
  FAILURE state is not, and unlike the Energy/Workouts cards Summary's streak and
  macros show no "couldn't load". Fixing it means giving `useHydration` a real
  error channel, which changes every screen that uses it — out of scope tonight.

## Error-state pass (2026-09-13)

**Step 0 — real touch input: STILL BLOCKED, with a narrower diagnosis.**
Accessibility was granted to osascript in System Settings, and it partly took:
System Events *reads* now work (`get position of window 1 of process "Simulator"`
returns the window origin, where last session the same call was denied). But
posting a synthetic mouse event still fails:

    tell application "System Events" to click at {-1127, -314}
    → osascript is not allowed assistive access. (-25211)

Reads allowed, `click at` denied. The likely cause is that `osascript` runs here
as a child of `claude.app`, so the trusted-process check resolves to that parent
rather than `/usr/bin/osascript` — the grant landed on the wrong binary. Per the
owner's instruction the four already-exhausted paths were not retried.

**Task 1 — the error-path fallback-to-seed bug. FIXED (`2227f55`).**
`useHydration` swallowed every fetch error and kept `error: null` ("the
mock-seeded store IS the offline experience"), so no caller could tell a
successful read from an outage and all of them rendered whatever the store
already held as current. The hook now distinguishes loading / loaded / failed,
keeps the real Error, clears it on a later success, and still leaves the store
alone on failure so a screen can keep showing what the device has — labelled.

Decisions taken:

- **No invented reasons.** The fetch layer supplies no user-facing cause, so the
  shared `LoadFailedNotice` says only "Couldn't load …" plus Try again. A test
  fails if any caller's message mentions a server, a network or a status code.
- **Label, do not hide.** Screens keep local rows visible under the notice —
  `food.tsx` used to blank its whole list on error (`if (loadError || …) return
  []`), which hid rows the device already had, including queued offline writes.
  Summary is the exception: its streak and macro numbers are replaced by the
  notice, because on a failed read those come from a seed that was never the
  user's data. That asymmetry is deliberate.
- **`hydrateDashboard` had to change too.** It used `Promise.allSettled`, which
  never rejects, so Summary would have called every outage a success. It now
  inspects the results and throws when the food or gym read failed. The profile
  read is deliberately NOT fatal — the avatar already falls back to a glyph.
- **One error for both sources** on Summary, so a food-only outage also labels the
  streak. Split per source if that coarseness ever misleads.
- **Parked screens inherit nothing.** `gym/streak`, `gym/history` and `gym/freeze`
  read `useGym().data` only and must not be edited, so they still show whatever
  the store holds with no failure indication. Not fixed, by constraint, and noted
  here rather than hidden.

Verified on device with no backend: Summary shows "Couldn't load your streak."
and "Couldn't load today's macros." in place of the seeded 13 and 104/135/38; the
Food tab shows the notice and keeps its rows.

**Task 2 — V1 keyboard avoidance: NOT ATTEMPTED this pass**, per the owner's
instruction to skip it if Step 0 failed. It remains unverified for the reasons in
the previous entry, now narrowed to "`click at` is denied while reads are
allowed". The remaining routes are: grant Accessibility to the host app
(`claude.app`) rather than `osascript`, accept the full-screen control card while
someone is at the machine, or restart the simulator integration so it re-reads
`xcode-select`.

## Keyboard verification attempt (2026-09-13, second session)

**Step 0 failed again; nothing was built.** Accessibility was granted to
"claude.app", and the same probe returned the same error:

    tell application "System Events" to click at {-1127, -314}
    → osascript is not allowed assistive access. (-25211)

Reads still work, so this is not a global switch. Two diagnostics narrow it:

- `UI elements enabled` is `true` — assistive access is on; the denial is
  per-responsible-process.
- The shell's ancestry is `zsh` → `…/Application Support/Claude/claude-code/2.1.266/claude.app/…/claude`
  → `/Applications/Claude.app/Contents/Helpers/disclaimer` → `/Applications/Claude.app`.
  **Two different bundles are named `claude.app`**, and macOS judges the
  responsible process, which resolves up to the one in `/Applications`.

Decision: the ONE untried target is `/Applications/Claude.app` (not the embedded,
version-stamped `claude-code/2.1.266/claude.app`, and not `/usr/bin/osascript`,
which was granted earlier and fixed only reads). If that grant also fails, this is
to be treated as a **permanent limitation of this environment** — five mechanisms
across four passes are enough. Even on success it stays fragile, because the
embedded bundle's path carries a version number that changes on update.

The durable alternative, if the check is ever worth automating: drive the app from
INSIDE the simulator (XCUITest / Maestro / Detox), which needs no host TCC. That
is a real piece of setup — this repo has no native test target — so it is logged
as a proposal, not started. Otherwise it is a 30-second manual check.

V1's keyboard avoidance therefore remains **unverified**, with the same split as
before: the sheet sizes to its content and the pill is on screen at rest
(verified on device), the `KeyboardAvoidingView` exists (verified by reading), and
whether the keyboard actually clears the pill and the fields is still unknown.

## V1 keyboard avoidance — CLOSED as a known limitation (2026-09-13)

Decided by the owner. This is **not pending and not blocked** — it is closed, and
no further automated attempts are to be made.

**What is verified, and how:**

- **The mechanism is correct by code review.** `SheetContent` wraps its body in a
  `KeyboardAvoidingView` (`behavior="padding"`) around a `ScrollView` whose last
  child is the save pill, with `keyboardShouldPersistTaps="handled"` and
  `keyboardDismissMode="interactive"`. That is the intended React Native pattern
  for this layout, and it applies to both sheets in question —
  `gym/log-session` (the Notes field) and `food/detail` (the number fields).
- **Sheet sizing and pill visibility are verified on device.** After the
  `fitToContents` fix (`7c8b804`), the whole form and the pill are on screen at
  rest; captured in `docs/followup/item1_log_session_pill.png` and again while
  exercising V6 in `docs/followup/item8_v6_sheet_presets.png`.

**What stays unconfirmed, by decision:** whether the raised keyboard actually
clears the focused field and the pill at runtime. Code review establishes that
the right mechanism is in place; it cannot prove the runtime result, and that
distinction is deliberately preserved here rather than rounded up to "verified".

**Why it is closed rather than deferred.** Host-driven touch input was pursued
across three sessions and five distinct mechanisms, all exhausted:

| Session | Report | Blocker reached |
|---|---|---|
| Hydration pass | `HYDRATION_AND_KEYBOARD_REPORT.md` | Native simulator tool cached "Xcode not selected"; full-screen approval timed out; raw drag does not focus a field; AX focus raises no keyboard |
| Error-state pass | `ERROR_STATE_AND_KEYBOARD_REPORT.md` | Accessibility granted to `osascript` fixed READS only; `click at` still `-25211` |
| Final attempt | `KEYBOARD_VERIFICATION_REPORT.md` | Accessibility granted to "claude.app" changed nothing; two bundles share that name and macOS judges the responsible process, `/Applications/Claude.app` |

The environment cannot post a synthetic mouse event into the Simulator, so the
software keyboard never appears and there is nothing to photograph. Continuing to
spend passes on the permission chase is not a good trade against the size of the
remaining risk.

**Two ways back in, if it ever matters:**

1. **A 30-second manual check**, available at any time: open `gym/log-session`,
   tap Notes, and look at whether the keyboard covers the pill; repeat on
   `food/detail`. This needs no tooling and settles it definitively.
2. **In-simulator test automation** (XCUITest, Maestro or Detox) is the durable
   path if this is ever revisited at scale. Driving the app from inside the
   simulator sidesteps host TCC entirely and would make the check repeatable in
   CI. It is real setup — this repo has no native test target — so it is recorded
   as the recommended approach, not as work in progress.

No code changed for this decision.

## Notifications (Row 10)

- `expo-notifications` (~56.0.26) was added with `npx expo install` on 27 Nov 2026. Only `src/lib/notifications/permissions.ts` and `src/lib/notifications/device.ts` import it. `src/lib/notifications/permissions.ts` is the only file that asks for permission, and only the reminders priming sheet (`src/components/domain/NotificationPriming.tsx`) calls it, so the system prompt never appears before the user has seen the sheet.
- The priming sheet shows once, after the first logged meal. Its answer (`granted`, `denied` or `not_now`; closing the sheet counts as `not_now`) stays on the device across sign-outs, because the system permission it stands in front of does too.

## Gym rows match today by date (Row 31, round 597)

- A gym store row's `date` is display text. `day`, the local calendar day, decides whether it is today's, compared with `todayISO()`. The dev seed rows have no `day`, so none of them counts as today's.
- Three assertions that pinned the "Today" label now pin `day`: `stores.test.ts` (one row for today after a log; it also no longer expects the seed's "Today" row to be replaced), `data/gymLoggedTodayMidnight.test.ts` (the second workout of the new day) and the `todayRows` helper in `data/sessionRowIdReuse.test.ts`.

## Unsent saves outlive the session (Row 31, round 705)

- Isa's decision: an unsent save survives an expired session and a deliberate sign-out, for the same account only. Every queued write carries the Clerk user id that queued it. Only the signed in user's writes are shown, counted or sent. Another account's sign-in removes the rest from the device.
- A write with no account id is dropped at sign-out and at sign-in. Local dev mode has no Clerk user, so its writes have none and sign-out still drops them.
- Deleting the account removes its unsent writes (`accountDeleted`), because there is nobody left to send them to.
- `ClerkBridge` is the only caller of `setQueueAccount`, so the queue's account is always Clerk's. It also flushes there; the launch flush can run before Clerk has loaded.
- Changed assertions:
  - `resetRegistry.test.ts`: the sign-out test keeps its assertion that the queue is empty, now for a write with no account id. The new tests expect an owned write to be hidden at sign-out, back for the same account and gone for another.
  - `data/foodOfflineEdit.test.ts` and `data/foodOfflineDelete.test.ts`: "sign-out clears it" expected nothing to be sent afterwards. Now nothing is sent while signed out, the same account sends it once, and another account never does. For the delete, a refresh shows both foods to another account, and keeps the food hidden for the same one.
  - `queueProperties.test.ts`: sign-out no longer empties the model's queue. The pending count is 0 while signed out, sign-in as another account empties it, and a request sent by an account that did not queue it fails the test.
- Round 727: edit-then-409 design written in OFFLINE_EDIT_409_DESIGN.md; build in round 728.
- Round 728: `queueFaultProperties.test.ts` excused every edit that met a 409 after a lost answer. It now excuses only one whose row was changed elsewhere, because the app recognises its own lost try and the edit must land.
- Round 730: `readItem` (`secureStore.ts`) rejects when the Keychain read failed, and `getItem` still answers null for both, because only a caller that writes back over what it read needs the difference. Unread data is never written over, except by a deliberate clear (sign-out, account deletion).
- Round 741: `daily.failedRead.test.ts` takes its Adelaide zone from the shared `timeZoneEnvironment.js` instead of a mocked `deviceTimeZone`; no assertion changed.
- Round 747, replacing the round 744 rule that a 4xx, 429 included, is not kept: a first food edit or delete is queued whenever a retry may succeed (`isRetryable`: no answer, 401, 408, 429, 5xx or an unreadable 2xx), as every other write is, because dropping it lost the user's change or brought a deleted food back. Any other 4xx is not kept, and queued edits and deletes replay independently, so one the server keeps failing holds up nothing behind it. Changed assertions: 429, 408 and 500 leave the "not queued" lists in `foodOfflineEdit.test.ts` and `foodOfflineDelete.test.ts`; `foodEditConflict.test.ts`, `scanDiscard.test.ts` and `scanSwipe.test.ts` use 422 for a refusal; `queueFaultProperties.test.ts` expects a busy server never to lose a write.
- Round 747: 408 is queued like 429.
- Round 748: a 409 whose row equals one of this device's recorded tries gives the app that row's version, whether the edit is then resent or found already saved. A queued edit sent before its food is on screen reads the row first, to record its try. A refresh that brings a version this device has already replaced is read once more, because it would put the old value back and the next save would undo the edit.

## AI consent belongs to one account (Row 5, round 799)

- The device record (`lume.aiConsent`) is JSON: the owner (Clerk user id), the choice, the time and the disclosure version. `hasAiConsent` is true only for that owner. A value with no owner (the old `'1'`), another owner or a wrong shape counts as not given, so anyone who consented before this change is asked once more.
- The server is not told of a consent the device does not hold for the signed in account. An answer that comes back after its user left is not stored.
- Local dev auth mode has no Clerk user, so its records have the owner `local`. It counts only in a build with no Clerk key; a signed out user of any other build has no consent.
- The version is stored and not compared: there is only one disclosure text so far.
- Changed assertions: `aiConsent.test.ts`, `phase14Regression.test.ts` and `aiConsentScreen.render.test.tsx` stored or expected `'1'`, and now use the record.

## Gym exercise steps are deduped by a step key (Row 31, item 10 gap 2, round 835)

- `POST /api/gym/sessions/{id}/exercises` reads `Idempotency-Step-Key`. Within a session, a repeat of the key answers with the existing exercise and stores nothing. The app's `Idempotency-Key` is not used: the offline queue sends the same one with every step of a workout, so it would drop every exercise after the first.
- With no step key every request inserts, as before. The app does not send one yet, so nothing changes for users until it does.
- No column, migration or new index: the exercise's id is made from the session id and the step key, and the primary key refuses a second row (`ON CONFLICT DO NOTHING`, then read the row, as for sessions and food logs). The SELECT then INSERT alternative had no column to look the key up in. A stored key with its own unique index would need a migration and Isa's OK.
- An exercise deleted before its step is sent again is stored again, as a deleted session is.

## Food sheet grams keep one decimal place (Row 31, round 1077)

- `food/detail.tsx` rounded the serving to whole grams on save, so a row logged at 12.5 g by a scan or a custom food was rewritten as 13 g when the sheet saved it unchanged, for example on a meal switch. Grams now keep one decimal place, as protein, carbs and fat do (`MACRO_PRECISION`), in the save, the grams chip, the "for N g" line and the rescale. The database stores grams as `double precision`, so nothing is lost there.
- Calories stay whole numbers: the design shows energy as a rounded figure.
- The grams pad stays whole numbers only (`numeric` mode). Changing its keyboard is a design change and was not asked for.

## Goals fields take whole numbers only (Row 31)

- Calories, macro grams, macro percent and fibre on `profile/goals.tsx` save only plain 0 to 9 digits that fit exactly (`wholeNumber`, screen-local). Exponents ("3e1"), negatives, decimals and a decimal comma ("12,6") save nothing and the box goes back to the stored value; before, they were read, rounded or clamped and saved.
- No new maximum: fibre and macro grams had none and still have none. Calories keep the store's floor and maximum (`clampCalories`); percent keeps its cap of 100.
- Changed assertion: `goals.accountSwitch.render.test.tsx` expected fibre "12,6" to save 13; it now saves nothing.
- Onboarding calorie draft (`onboarding/targets.tsx`) takes whole numbers only (screen-local `wholeNumber`): bad input saves nothing, the box goes back to the shown target and the range is stated; no new maximum.
- Switching back to cm after an unreadable ft/in height keeps the last good cm height (pinned by `src/__tests__/render/measurements.render.test.tsx`).

## Exercise picker read failure offers Retry (Row 31, round 1108)

- `useExercises` now returns `refetch`, and the picker's `LoadFailedNotice` gets `onRetry={refetch}`, as the templates, muscles and freeze screens already do. Retry uses the shared `common.tryAgain` copy, so no new string.
- Changed assertion: `exercisePicker.failed.render.test.tsx` expected no Retry on a failed read ("useExercises has no refetch"); it now expects Retry and that it reads the library again.

## A Help screen rating is not the day's feedback prompt (Row 31, round 1129, 2026-12-04)

- The once-a-day limit holds back only the prompt the app shows unasked (the thumbs chip). A rating the user chooses to send from Help and feedback (`FeatureRatingForm`) still records that feature's 30-day wait through `recordPrompt`, but keeps the stored `lastPromptAt`, so the chip may still ask about another feature that day. Before, every Help screen rating held the chip back for 24 hours.
- Unchanged: the chip still shows at most once a day, and a chip shown today still holds back a Help screen rating of another feature until the next day (`canRateFeature`).
- Changed assertion: `feedbackRating.render.test.tsx` "a sent rating is recorded, so the next one is held back" expected `lastPromptAt: NOW` and another feature held back; it is now "a sent rating holds back that feature, not the day", expects `lastPromptAt` unchanged (`null`), another feature open and the rated feature held. Pinned by `feedbackRatingChipHold.render.test.tsx`.

## "Set my own" starts from the recommendation on screen (Row 31, round 1135, 2026-12-04)

- `customGoals` was seeded once, when the settings store was created, from the user store's default profile. Choosing "Set my own" therefore replaced the recommendation on screen (the server's goals row) with unrelated numbers, which became the targets used everywhere. "Reset to AI recommendation" used the local derivation, not the server row that AI mode shows.
- `resetGoalsToAi` now uses `serverGoals`, falling back to the local derivation when there is no row, and the Goals screen calls it when the mode changes from AI to custom and the user has set no targets of their own. Custom targets the user set are kept when they go back to AI and then to custom again. Custom targets, the `customGoalsSet` flag and the goal mode are saved on device storage per account (`lume.customGoals.<account id>`), restored at sign-in, and cleared on sign-out and on Reset to recommended.
- No assertion changed. Pinned by `goalsSetOwnStartsFromRecommendation.render.test.tsx`.

## Quick add does not log 0 kcal (Row 31, round 1143, 2026-12-04)

- The −50 disc and a cleared typed figure both reach 0, and "Add 0 kcal" then saved an empty "Quick add" row (the server takes 0). The pill is now disabled at 0 and `add()` returns early, because a 0 kcal row logs nothing and only clutters the day. Pinned by `quickAdd.limits.render.test.tsx`.

## My dishes + Add holds a dish to the per-entry bound (Row 31, round 1144, 2026-12-04)

- `POST /api/food/saved` keeps a saved food without the per-entry bound, so the one-tap + Add on My dishes could log a dish the server then refused: it showed "Added" and the row was dropped. It now refuses with the same message as Quick add, saved meals and recipes, because every other log path already checks `overEntryLimit` first. Pinned by `savedDishAddOverLimit.render.test.tsx`.

## Scan review gram figures show one decimal in the app language (Row 31, round 1151, 2026-12-04)

- The weight slider, top and side view figures and their labels, the usual-portion line and the typical hint on `ScanReviewCard.tsx` now use `formatDecimal(grams, 1)`, so a figure of 1,000 g or more gets a thousands separator and fr shows a decimal comma. One decimal was the brief for this round. Weights snap to 5 g, so whole figures now read "200.0 g"; Isa should confirm that over whole grams. The gram values in `scanCards.strings.render.test.tsx` changed to match (en 200.0, es and fr 200,0). Pinned by `ScanReviewCardGrams.render.test.tsx`.

## Scan review multipliers already stay in the slider range: no change (Row 31, round 1152, 2026-12-04)

- The ½×, 1× and 2× buttons in `ScanReviewCard.tsx` already pass through `snap(value, min, max)` with the slider's own `rangeFor` bounds, so no result can leave the range (12.5 g estimate: range 4–31 g, results 5, 15 and 25 g; none out of range for any estimate from 0.5 g to 3,000 g). The round 1151 NEXT item was wrong, so no code or test was added.

## A pasted thousands comma in decimal mode is a separator (Row 31, round 1315, 2026-12-05)

- In decimal mode, `NumberEntryBar.tsx` reads commas as thousands separators only when the whole text is grouped in thousands: a leading group of 1 to 3 digits not starting with 0, then one or more ",ddd" groups, then an optional decimal part. So "1,234" gives 1234 and "1,234.5" gives 1234.5. Any other comma is a decimal point: "12,5" gives 12.5, and "0,500" gives 0.5 (no one writes five hundred that way). Whole-number mode already dropped every comma and is unchanged. Typing key by key is unaffected, because the field shows the sanitised point after the first comma. Pinned by `numberEntryBarProperties.render.test.tsx` (round 1315 block).

## A pasted es-style number in decimal mode keeps its decimal comma (Row 31, round 1317, 2026-12-05)

- In decimal mode, `NumberEntryBar.tsx` drops the points first when the whole text is point-grouped in thousands and ends in a decimal comma: a leading group of 1 to 3 digits not starting with 0, one or more ".ddd" groups, then ",digits". So "1.234,5" gives 1234.5. Plain "1.234" has no comma and stays 1.234; the round 1315 comma rule is unchanged, and whole-number mode is unchanged. At the bar's default 6-character cap, a longer result such as "12.345,678" (9 characters once kept) is refused whole, as any over-long entry is. Pinned by `numberEntryBarProperties.render.test.tsx` (round 1317 block).

## Legal pages open lume.fit in the in-app browser (Row 35, 2026-12-07)

- One constant, `LEGAL_URLS` in `src/lib/legal.ts`, holds `https://lume.fit/privacy` (already the App Store privacy URL) and `https://lume.fit/terms`. The row names only these two; there is no separate health-disclaimer page, because the website's Terms carry it and the in-app `HealthDisclaimer` line stays where it is. `useOpenLegalPage` opens them with `expo-web-browser` `openBrowserAsync`; if that throws, a toast reads "Couldn't open the page. You can read it at <url>" (en only, `legal.openFailed`), and a second tap while a sheet is open does nothing.
- `/legal/privacy` and `/legal/terms` stay as routes so old links still work: each opens its page and steps back (`LegalRedirect`). Sign-up, the paywall (its row 14 terms text unchanged), Settings and Settings → Privacy call the helper directly.
- The in-app copy is no longer shown, so `LegalScreen.tsx` was deleted, and so were the tests that rendered that copy: `legalTerms`, `legalPrivacy`, `privacyScreen` and `termsDisclaimer` render tests, and `legalParity.test.ts` (in-app section order, date and claims against `legal/manifest.json`; the website half stays in `web/scripts/check-legal.mjs`). Its reachability checks moved to `legalLinks.render.test.tsx`. Tests that expected `router.push('/legal/...')` now expect `openBrowserAsync` with the URL (signup, paywall terms, paywall screen, Settings privacy link); the Settings double-tap test now uses the Support row, as the Privacy Policy row no longer pushes a route. `authBilling.test.ts` no longer lists `src/app/legal/terms.tsx` among surfaces that read `TRIAL_DAYS`.
- Parked: the `legal.privacy` and `legal.terms` locale strings in en, es and fr are now unused. Removing them edits es and fr and needs Isa's go-ahead.
