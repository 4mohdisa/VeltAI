# Lume Loop Notes: Phase 4
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push or merge.

## ACTION FOR ISA
Not blocking. Before deploy: apply migrations 20261130000001_feedback_feature_rating.sql and 20261201000001_food_logs_user_food_name_idx.sql (the index locks writes; run at a quiet time). Pin Dockerfile Go patch. Choose LUME_DB_MAX_CONNS (default 10). Select storekit/Lume.storekit in the Xcode scheme. Approve LUME_GEMINI_SCAN_MODEL (default gemini-3.5-flash-lite). Live USDA and Open Food Facts calls need USDA_API_KEY and a daily budget. Maestro sign in steps in OWNER_CHECKS_phase4.md.

## State (round 530)
BUILT: 1-6 (6b partial), 7, 8, 9, 10-19, 21, 22 (closed round 530), 29. Phase 3 rows 6, 13, 14, 15 BUILT.
PARTIAL: 6b, 14a, 14b, 20, 31. DIFFERENT: 23-28, 30.
Rows 16 and 18: loop says BUILT, PHASE4_ROWS.md says DIFFERENT. Reconcile in round 531.
Checkpoint at 525 and 527 green (tsc 0; Jest 352 suites, 2,242 tests).
Round 529: row 22 follow-up done. Round 530: quick add (row 22 step 3, last step). Round 531: full Jest checkpoint, then reconcile rows 16 and 18.

## Row 20 (PARTIAL)
Both scan clients hardcode gemini-2.5-flash (404 live). Parked after two follow-ups.

## Parked (fix only in its row)
- 22 (closed): search row and recipe show 0 for unknown calories; Australian food table turns missing macros into 0 on server; FoodResult type lives in protected mock/data.ts; VoiceOver reads the dash as nothing (needs a new string); em dash vs en dash in dashboard/week.tsx; logging stores 0 for unknown figures (KNOWN_ISSUES).
- 20: scan model not wired (read LUME_GEMINI_SCAN_MODEL in both clients, one live recheck); Gemini null or {} accepted; Google reroute from 1 Dec untested; insights Gemini path no live test; Claude client uses legacy claude-fable-5; AI calls logged at test end; AI_COSTS.md daily limit 40 vs code 20; scans uncosted; Anthropic live test needs LUME_TEST_ANTHROPIC_API_KEY (Isa).
- 21: AFCD turns missing protein, carbs, fat into 0; search returns 200 with no outside results when OFF and USDA both fail; USDA Atwater-only energy counts as missing; 429 shows same message as other barcode failures; OFF values not range checked; optFloat comment mixes two functions.
- 14a: chip not wired after feature use; feature_rated analytics; no don't-ask-again; Ask me switch; npm run feedback; Settings throttle ruling (Isa). leaving_reason rows appear in export.
- 8: win back copy (Isa); cancelled plan opens winback; failed payment without grace shows See plans; refunded or past-end plans show RevenueCat paywall; banner Manage link lacks iOS check; restore cancel error untested; Restore pressable during purchase.
- 7: trial copy; Restore pressable during purchase; Subscribe during restore. 9: usage sentence (Isa copy); leaving_reason shared by leaving.tsx and MyFeedback.tsx; random map order in retention.Messages; Apple signature and appAppleId unchecked (flag off); seed_heavy for summary p95.
- 19: gym sessions query misleads planner; profile insert repeated on food log create; brain rebuild cost unmeasured.
- Docs (30): CONFIG.md prices; TESTFLIGHT.md and ENV_SHEET say one product (there are two); CONFIG.md veltai:// unchecked; OWNER_CHECKS says StoreKit file still needed.
- Debug: null context; retry drops fields. Food: scan log delete FK; portion pref wipes meal type; saved food skips nutrition checks.
- Gym: exercise POST 200 not 201; session PATCH accepts future date and negative duration.
- Goals: weight_goal, activity_level, source unchecked; onboarding skips sex, units. Recipes: random UUID order; PATCH and meal_type unchecked.
- Integrations: sync caps 50/25; expired token 502; unknown provider 503. Legal: web legal lacks push, Sentry, PostHog.
- Push: DELETE after 401; stale tokens. Schedules: meal median across midnight; quiet hours.
- RevenueCat ignores PAUSED, EXTENDED, NON_RENEWING, TEMPORARY.
- Backend: 49 id::text queries; schedule sorts before LIMIT 30; swallowed errors; no long text cap.
- Scan: HEIC and WebP skip bitmap check; corrupt files with valid signature reach Gemini.
- Security: rate limits untested in report; TestPG redirect test records unfixed behaviour (flip when guard lands).
- Rows 16, 18: validation gaps on recipes, saved meals, goals, onboarding.
- Npm: 39 findings left. Migrations: schema test skips columns; no CONCURRENTLY guard.
- Code: hardcoded strings; 243 console lines; two useApi; reanimated mock; verify lints src and scripts only.
- Tests: 4 refetch and lifecycle gaps; 6 copies of helpers; react-test-renderer noise.
- Docs: LUME_TEST_DATABASE_URL. Security headers test covers middleware only. Dockerfile golang:1.26-bookworm unpinned.
- Leaving_reason and feedback: MyFeedback and export.

## Blocked on Isa (do not retry)
Migration approvals (food delete, recipe order); integration paging; null context fix; null byte 400 guard; shared test helper; shared rate limiter or redirect guard; coverage scope; 403 vs 404 (403 kept); RevenueCat shared header; pool size. Copy: consent, win back, leaving, target weight, paywall terms, Terms free tier, retention usage message. Apple and RevenueCat: Retention access, sandbox, Apple sheet, 7c key. Push and HealthKit: categories, switches, purpose strings, device steps. Store: age rating, demo account, URLs. Tooling: CI, E2E account. Confirm: scan body limit 24 MB; scan model approval. Dependencies: expo 56.0.24, expo-router 56.2.22, @clerk/clerk-expo 2.20.4, high npm findings. Throttle ruling for 14a.

## Protected
src/lib/mock/data.ts, src/__tests__/helpers/useApiHarness.ts, ios/, listSessions defaults in src/lib/api.ts, backend/tests/scan/learning_store_pg_test.go, foodDays.test.ts (add branches only), loop files, .claude/settings.json, storekit/. Existing migrations are never edited.

## Decisions (never delete)
- Local Postgres and sandbox keys only. Deploys are Isa's.
- English only at launch (Isa override, 25 Nov). es and fr untouched. Parity: es and fr must have no keys missing from en. New strings en only, listed in localeParity.test.ts.
- Onboarding: target optional; Continue never disabled; calorie floor 1500 (1200 female).
- 402 opens /onboarding/paywall via paywallHref in nav.ts (only builder).
- Deletion: Clerk first, then rows; Clerk 404 counts as deleted.
- AI consent gated on server; Anthropic only when LLM_PROVIDER=claude.
- Only src/lib/billing/purchases.ts imports RevenueCat. Trial only when store says eligible. No price text in Apple messages.
- Restore cancel detected by RevenueCat code 1.
- Retention flag off. No food, body or workout values in analytics. Analytics and notifications off by default.
- Health: null when not granted.
- Snapshots by hand, never -u. Rows 16-17: rollback is forward fix only.
- Rate limits only through an existing limiter; none means park, headers only.
- Each test package keeps its own helper copies until Isa approves a shared package.
- Scan body limit 24 MB on scan routes, image 15 MB decoded.
- StoreKit config in storekit/. Entitlement pro; trial 7 days. Auth fixed 30 Nov 2026.
- Row 19 accepted BUILT with default pool size 10.
- Live AI calls only in row 20, gated by LUME_TEST_LIVE_AI=1, max 30 a day.
- Round 518: scan model moved to LUME_GEMINI_SCAN_MODEL, default gemini-3.5-flash-lite.
- Round 520: row 20 parked as PARTIAL. One component per prompt.
- Round 523: unknown food figures show an en dash, never 0. Logging of unknown figures parked.
- Round 524: recipe totals sum known figures; dash only when all unknown.
- Round 526: unknown calories may still be logged; stored 0 parked in KNOWN_ISSUES.md.
- Round 528: one screen per prompt. String rule settled: en only.
- Round 529: row 22 follow-up used. Quick add moved to round 530.
- Round 530: row 22 closed BUILT after quick add (time box passed). Leftovers parked. Prompt rewritten to 5 steps and branch rule added (previous rejected).

## Gotchas
Jest: full paths, --ci, output redirected, never -u. en.json and detail.tsx fail Prettier at HEAD: never --write. Go TestPG: LUME_TEST_DATABASE_URL on command line only. Shell may run Node 24: use Node 22. govulncheck: run from backend/ only. npm ci removes the local expo-modules-jsi patch: reapply before a simulator build. Tests rendering skeletons must mock LoadingSkeleton.

## Next
Round 530: row 22 step 3 (quick add dash in food.tsx), row 22 BUILT. Round 531: full Jest and tsc checkpoint, reconcile rows 16 and 18. Round 532: row 14a chip wiring (one follow-up at most). Then row 23 (first simulator and Maestro flows), 24 and so on. Row 31 last. Park any row past its time box.