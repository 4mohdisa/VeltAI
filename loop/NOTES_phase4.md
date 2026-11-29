# Lume Loop Notes: Phase 4
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push or merge.

## ACTION FOR ISA
None blocking. If handovers fail: claude auth login or claude setup-token.
OWNER: apply supabase/migrations/20261130000001_feedback_feature_rating.sql to hosted Supabase before deploying the backend.
OWNER: select storekit/Lume.storekit in the Xcode scheme; match lume_pro_monthly and lume_pro_annual to RevenueCat sandbox products.
OWNER: Maestro sign in steps (row 8) in OWNER_CHECKS_phase4.md.

## State (round 512)
BUILT: 1-5, 6 (6b partial), 7, 8, 9, 10-18, 14a, 14b (leftovers parked), 29, 2.2, 2b-2d. Phase 3 rows 6, 13, 14, 15 BUILT.
PARTIAL: 6b, 31. DIFFERENT: 19-28, 30.
Round 511: row 9 BUILT, usage message parked as Isa copy.
Round 512: clearing 2 secrets scan findings in injection_pg_test.go (verify gate).

## Parked (fix only in its row)
- 14a: chip not wired after feature use; feature_rated analytics; no don't-ask-again; Ask me switch; npm run feedback; Settings ratings throttle ruling (Isa).
- Row 8: win back copy (Isa); running cancelled plan opens winback.tsx (accepts expired); failed payment with no grace shows See plans; refunded and past-end plans show RevenueCat paywall; returning subscriber sees onboarding wording; banner Manage link lacks iOS check; resubscribe saves paywall as last onboarding step; restore cancel error untested; paywall Restore pressable during purchase.
- Row 7: trial copy.
- Row 9: usage message sentence (Isa copy); leaving_reason constant shared between leaving.tsx and MyFeedback.tsx; retention.Messages random map order; Apple payload signature and appAppleId not checked (flag off, needs signed test request); seed_heavy needed for summary p95 test.
- Docs (30): CONFIG.md:87 prices; TESTFLIGHT.md and docs/ENV_SHEET.md say one product (there are two); CONFIG.md veltai:// unchecked; OWNER_CHECKS_phase4.md says StoreKit file still needed. Reconcile rows 16 and 18 status in PHASE4_ROWS.md.
- Debug: null context; retry drops fields.
- Food: scan log delete FK; portion pref wipes meal type; saved food skips nutrition checks.
- Gym: exercise POST 200 not 201; session PATCH accepts future date and negative duration.
- Goals: weight_goal, activity_level, source unchecked; onboarding skips sex, units.
- Recipes: random UUID order; PATCH, meal_type unchecked.
- Integrations: sync caps 50/25; expired token 502; unknown provider 503.
- Legal: web legal lacks push, Sentry, PostHog.
- Push: DELETE after 401; stale tokens.
- Schedules: meal median across midnight; quiet hours.
- RevenueCat ignores PAUSED, EXTENDED, NON_RENEWING, TEMPORARY.
- Backend: 49 id::text queries; schedule sorts before LIMIT 30; swallowed errors; no long text cap.
- Scan: failed Gemini call counts against quota (row 20); HEIC and WebP skip bitmap check; corrupt files with valid signature reach Gemini; photo 'hello' gives 415.
- Security: rate limits untested in report.
- Rows 16 and 18: validation gaps on recipes, saved meals, goals, onboarding; confirm deliberate before launch.
- Npm: 39 findings left; no expo or clerk downgrades.
- Migrations: schema test skips columns; no CONCURRENTLY guard.
- Code: hardcoded strings; 243 console lines; two useApi; reanimated mock; root JS unlinted.
- Tests: 4 refetch and lifecycle gaps. Helpers: 6 copies of signedTokens, seedOwner, wantErrorEnvelope.
- Docs: LUME_TEST_DATABASE_URL. Security headers test covers middleware only.
- Dockerfile golang:1.26-bookworm unpinned (Isa pins at deploy).

## Blocked on Isa (do not retry)
Migration approvals (food delete, recipe order); integration paging; null context fix; null byte 400 guard; shared test helper; shared rate limiter or redirect guard; coverage scope; 403 vs 404 (403 kept); RevenueCat shared header. Copy: consent, win back, leaving, target weight, paywall terms, Terms free tier, retention usage message. Apple and RevenueCat: Retention access, sandbox, Apple sheet, 7c key. Push and HealthKit: categories, switches, purpose strings, device steps. Store: age rating, demo account, URLs. Tooling: CI, E2E account. Confirm: scan body limit 24 MB. Dependency: expo 56.0.24, expo-router 56.2.22, @clerk/clerk-expo 2.20.4 and high npm findings (native rebuild). Throttle ruling for 14a Settings ratings.

## Protected
src/lib/mock/data.ts, src/__tests__/helpers/useApiHarness.ts, ios/, listSessions defaults in src/lib/api.ts, backend/tests/scan/learning_store_pg_test.go, foodDays.test.ts (add branches only), loop files, .claude/settings.json, storekit/.

## Decisions (never delete)
- Local Postgres and sandbox keys only. Deploys are Isa's.
- English only at launch. es and fr untouched. Parity: es and fr must have no keys missing from en.
- Onboarding: target optional; Continue never disabled; calorie floor 1500 (1200 female).
- 402 opens /onboarding/paywall via paywallHref in nav.ts (only builder).
- Deletion: Clerk first, then rows; Clerk 404 counts as deleted.
- AI consent gated on server; Anthropic only when LLM_PROVIDER=claude.
- Only src/lib/billing/purchases.ts imports RevenueCat. Trial only when store says eligible. No price text in Apple messages.
- Restore cancel detected by RevenueCat code 1.
- Retention flag off. No food, body or workout values in analytics. Analytics and notifications off by default.
- Health: null when not granted.
- Snapshots by hand, never -u.
- Rows 16-17: route list from source; rollback is forward fix only.
- Row 18 BUILT round 493. Secrets scan masks values. No shared guard without approval.
- Redirect finding: tripwire test; flip when guard lands.
- Rate limits only through an existing limiter; none means park, headers only.
- Each test package keeps its own helper copies until Isa approves a shared package.
- Security headers only in existing middleware; no HSTS (local HTTP).
- Prompts max 5 numbered steps (loop limit), per Isa's override of 8.
- Scan body limit 24 MB on scan routes (maxScanBody), 413 on oversize; image 15 MB decoded.
- StoreKit config in storekit/. Entitlement pro; trial 7 days.
- Auth fixed 30 Nov 2026. Stop for auth only on a real auth error from a prompt this session.
- Round 500: 14a follow-up used; set BUILT with leftovers parked. Round 509: 14a and 14b set BUILT.
- Round 508: full Jest checkpoint done.
- Round 509-510: row 9 chosen; Jev said ask, rules forbid asking.
- Round 511: row 9 BUILT, usage copy parked.
- Round 512: secrets scan fix chosen before row 19 because npm run verify is red.

## Gotchas
Jest: full paths, --ci, output redirected, never -u. en.json and detail.tsx fail Prettier at HEAD: never --write. Go TestPG: LUME_TEST_DATABASE_URL on command line only (postgres://localhost:5432/lume_test_local?sslmode=disable). Shell may run Node 24: use Node 22. govulncheck: run from backend/ only. npm lockfile: back up before update. npm ci removes the local expo-modules-jsi patch (JavaScriptRuntime.swift): reapply before any simulator build. Tests rendering skeletons must mock LoadingSkeleton.

## Round log (condensed)
182-203: rows 16, 17 BUILT. 204, 209 checkpoints green. 205-208, 480-493: row 18 and 18a-c, 4a-c. 210-479: auth failures and expiry. 494-496: npm audit, safe update. 497-500: 14a. 501-505: row 7, StoreKit file. 506-507: row 8. 508: checkpoint green. 509-510: row 9 inventory, response time test, Apple request fixture. 511: row 9 BUILT.

## Next
Round 512: secrets scan findings cleared (injection_pg_test.go). Round 513 onward: row 19 (load and performance), rows 20 to 30, row 31 last. Row 30 picks up the docs conflicts and the row 16 and 18 reconcile. Full Jest checkpoint due before row 19 closes.