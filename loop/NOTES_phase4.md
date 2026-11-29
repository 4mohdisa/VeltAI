# Lume Loop Notes: Phase 4
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push or merge.

## ACTION FOR ISA
None blocking. Handover failures: claude auth login or claude setup-token.
OWNER: apply supabase/migrations/20261130000001_feedback_feature_rating.sql before deploying the backend.
OWNER: select storekit/Lume.storekit in the Xcode scheme; match products to RevenueCat sandbox.
OWNER: Maestro sign in steps (row 8) in OWNER_CHECKS_phase4.md.
OWNER: pin Dockerfile Go patch at deploy.

## State (round 516)
BUILT: 1-18 (6b partial noted), 29. Phase 3 rows 6, 13, 14, 15 BUILT.
PARTIAL: 6b, 14a, 14b, 31. Row 7, 8, 9 BUILT with parked items below.
In progress: 19 (load tool). DIFFERENT: 20-28, 30.
Rows 16 and 18: status cells read BUILT (file wins over handover).
Round 515 verify green on lume_test_local (352 suites, 2,234 tests, 3,183 Go tests, 0 skipped).

## Row 19 time box
Started round 516. Park leftovers at round 527. Close at round 530.

## Parked (fix only in its row)
- 14a: chip not wired after feature use; feature_rated analytics; no don't-ask-again; Ask me switch; npm run feedback; Settings ratings throttle ruling (Isa).
- Row 8: win back copy (Isa); cancelled plan opens winback; failed payment with no grace shows See plans; refunded or past-end plans show RevenueCat paywall; banner Manage link lacks iOS check; restore cancel error untested; paywall Restore pressable during purchase.
- Row 7: trial copy.
- Row 9: usage sentence (Isa copy); leaving_reason shared by leaving.tsx and MyFeedback.tsx; random map order in retention.Messages; Apple signature and appAppleId unchecked (flag off); seed_heavy for summary p95.
- Docs (30): CONFIG.md prices; TESTFLIGHT.md and ENV_SHEET say one product (there are two); CONFIG.md veltai:// unchecked; OWNER_CHECKS says StoreKit file still needed.
- Debug: null context; retry drops fields.
- Food: scan log delete FK; portion pref wipes meal type; saved food skips nutrition checks.
- Gym: exercise POST 200 not 201; session PATCH accepts future date and negative duration.
- Goals: weight_goal, activity_level, source unchecked; onboarding skips sex, units.
- Recipes: random UUID order; PATCH and meal_type unchecked.
- Integrations: sync caps 50/25; expired token 502; unknown provider 503.
- Legal: web legal lacks push, Sentry, PostHog.
- Push: DELETE after 401; stale tokens.
- Schedules: meal median across midnight; quiet hours.
- RevenueCat ignores PAUSED, EXTENDED, NON_RENEWING, TEMPORARY.
- Backend: 49 id::text queries; schedule sorts before LIMIT 30; swallowed errors; no long text cap.
- Scan: failed Gemini call uses quota (row 20); HEIC and WebP skip bitmap check; corrupt files with valid signature reach Gemini.
- Security: rate limits untested in report. TestPG redirect test records unfixed behaviour: flip when guard lands.
- Rows 16 and 18: validation gaps on recipes, saved meals, goals, onboarding; confirm before launch.
- Npm: 39 findings left; no expo or clerk downgrades.
- Migrations: schema test skips columns; no CONCURRENTLY guard.
- Code: hardcoded strings; 243 console lines; two useApi; reanimated mock; verify lints src and scripts only; root JS not linted.
- Tests: 4 refetch and lifecycle gaps; 6 copies of helpers; react-test-renderer deprecation noise.
- Docs: LUME_TEST_DATABASE_URL. Security headers test covers middleware only.
- Dockerfile golang:1.26-bookworm unpinned.

## Blocked on Isa (do not retry)
Migration approvals (food delete, recipe order); integration paging; null context fix; null byte 400 guard; shared test helper; shared rate limiter or redirect guard; coverage scope; 403 vs 404 (403 kept); RevenueCat shared header. Copy: consent, win back, leaving, target weight, paywall terms, Terms free tier, retention usage message. Apple and RevenueCat: Retention access, sandbox, Apple sheet, 7c key. Push and HealthKit: categories, switches, purpose strings, device steps. Store: age rating, demo account, URLs. Tooling: CI, E2E account. Confirm: scan body limit 24 MB. Dependencies: expo 56.0.24, expo-router 56.2.22, @clerk/clerk-expo 2.20.4 and high npm findings (native rebuild). Throttle ruling for 14a Settings ratings.

## Protected
src/lib/mock/data.ts, src/__tests__/helpers/useApiHarness.ts, ios/, listSessions defaults in src/lib/api.ts, backend/tests/scan/learning_store_pg_test.go, foodDays.test.ts (add branches only), loop files, .claude/settings.json, storekit/. Existing migrations are never edited.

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
- Rows 16-17: rollback is forward fix only.
- Rate limits only through an existing limiter; none means park, headers only.
- Each test package keeps its own helper copies until Isa approves a shared package.
- Scan body limit 24 MB on scan routes, image 15 MB decoded.
- StoreKit config in storekit/. Entitlement pro; trial 7 days.
- Auth fixed 30 Nov 2026. Stop for auth only on a real auth error from a prompt this session.
- Row 19 load tool excludes AI routes; index fixes only in new migrations; time box applies.
- Prompts kept to 5 numbered steps (loop rejected an 8 step prompt, round 515 handover).

## Gotchas
Jest: full paths, --ci, output redirected, never -u. en.json and detail.tsx fail Prettier at HEAD: never --write. Go TestPG: LUME_TEST_DATABASE_URL on command line only. Shell may run Node 24: use Node 22. govulncheck: run from backend/ only. npm lockfile: back up before update. npm ci removes the local expo-modules-jsi patch: reapply before any simulator build. Tests rendering skeletons must mock LoadingSkeleton.

## Round log (condensed)
182-203: rows 16, 17 BUILT. 204, 209 checkpoints green. 205-208, 480-493: row 18 and 18a-c, 4a-c. 210-479: auth failures and expiry. 494-496: npm audit, safe update. 497-500: 14a. 501-505: row 7, StoreKit file. 506-507: row 8. 508: checkpoint green. 509-511: row 9. 512: secrets scan clean. 513-515: verify green.

## Next
Round 516: row 19 step 1 (load tool, before numbers). Round 517-518: EXPLAIN, one index migration, pool config, after numbers. Round 519 or later: close row 19 or park leftovers. Then rows 20 to 30 in order, row 31 last. Park any row past round 12 of its time box.