# Lume Loop Notes: Phase 4
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push or merge.

## ACTION FOR ISA
Not blocking. Before deploy: apply supabase/migrations/20261130000001_feedback_feature_rating.sql and 20261201000001_food_logs_user_food_name_idx.sql (index blocks food log writes while building; run at a quiet time). Pin Dockerfile Go patch. Choose hosted LUME_DB_MAX_CONNS (default 10). Select storekit/Lume.storekit in the Xcode scheme. Approve scan model LUME_GEMINI_SCAN_MODEL (default gemini-3.5-flash-lite) and wire it into both scan clients (see row 20). Maestro sign in steps in OWNER_CHECKS_phase4.md.

## State (round 520)
BUILT: 1-6 (6b partial), 7, 8, 9, 10-19, 29. Phase 3 rows 6, 13, 14, 15 BUILT.
PARTIAL: 6b, 14a, 14b, 20, 31. DIFFERENT: 21-28, 30.
Now: row 21 (food data API tests).

## Row 20 time box (closed)
Started 517. Follow-up 518 (model not switched). Follow-up 519 (live 404 persists; scan model still hardcoded). Round 520: parked, moved on. Status PARTIAL because the scan core function fails with the current key.

## Parked (fix only in its row)
- 20: SCAN MODEL NOT WIRED: both scan clients hardcode gemini-2.5-flash (404 live); fix is read LUME_GEMINI_SCAN_MODEL in both clients, then one live recheck. Gemini null or {} accepted as result; Google reroute from 1 Dec untested; insights Gemini path has no live test; Claude client uses legacy claude-fable-5 (claude-fable-5-2 newer); AI calls logged at test end, so a killed run goes uncounted; AI_COSTS.md says daily limit 40 (code 20) and scans uncosted; Anthropic live test needs LUME_TEST_ANTHROPIC_API_KEY (Isa).
- 14a: chip not wired after feature use; feature_rated analytics; no don't-ask-again; Ask me switch; npm run feedback; Settings throttle ruling (Isa).
- 8: win back copy (Isa); cancelled plan opens winback; failed payment without grace shows See plans; refunded or past-end plans show RevenueCat paywall; banner Manage link lacks iOS check; restore cancel error untested; Restore pressable during purchase.
- 7: trial copy.
- 9: usage sentence (Isa copy); leaving_reason shared by leaving.tsx and MyFeedback.tsx; random map order in retention.Messages; Apple signature and appAppleId unchecked (flag off); seed_heavy for summary p95.
- 19: gym sessions query misleads planner; profile insert repeated on food log create; brain rebuild cost unmeasured; pool default (Isa picks size).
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
- Scan: HEIC and WebP skip bitmap check; corrupt files with valid signature reach Gemini.
- Security: rate limits untested in report. TestPG redirect test records unfixed behaviour: flip when guard lands.
- Rows 16, 18: validation gaps on recipes, saved meals, goals, onboarding.
- leaving_reason rows appear in export.
- Npm: 39 findings left; no expo or clerk downgrades.
- Migrations: schema test skips columns; no CONCURRENTLY guard.
- Code: hardcoded strings; 243 console lines; two useApi; reanimated mock; verify lints src and scripts only.
- Tests: 4 refetch and lifecycle gaps; 6 copies of helpers; react-test-renderer noise.
- Docs: LUME_TEST_DATABASE_URL. Security headers test covers middleware only.
- Dockerfile golang:1.26-bookworm unpinned.

## Blocked on Isa (do not retry)
Migration approvals (food delete, recipe order); integration paging; null context fix; null byte 400 guard; shared test helper; shared rate limiter or redirect guard; coverage scope; 403 vs 404 (403 kept); RevenueCat shared header; pool size. Copy: consent, win back, leaving, target weight, paywall terms, Terms free tier, retention usage message. Apple and RevenueCat: Retention access, sandbox, Apple sheet, 7c key. Push and HealthKit: categories, switches, purpose strings, device steps. Store: age rating, demo account, URLs. Tooling: CI, E2E account. Confirm: scan body limit 24 MB; scan model approval. Dependencies: expo 56.0.24, expo-router 56.2.22, @clerk/clerk-expo 2.20.4, high npm findings. Throttle ruling for 14a.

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
- Auth fixed 30 Nov 2026.
- Row 19 accepted BUILT with default pool size 10.
- Live AI calls only in row 20, gated by LUME_TEST_LIVE_AI=1, max 30 a day.
- Round 518: scan model moved to LUME_GEMINI_SCAN_MODEL, default gemini-3.5-flash-lite (2.5 shuts down 1 Dec 2026). One default change to reverse.
- Round 519: kept run over Jev's ask (89%). Isa's rule is never ask; rule 6 allows one follow-up.
- Round 520: row 20 parked as PARTIAL after second follow-up. Kept run over Jev's ask (84%): Isa's rule is never ask. Prompts up to 8 steps per Isa, but the loop enforces 5: keep to 5.
- Rows 16 and 18 BUILT per loop notes; the 30 Nov handover is stale.
- Prompts up to 5 numbered steps (loop limit), max 3 screens or components.

## Gotchas
Jest: full paths, --ci, output redirected, never -u. en.json and detail.tsx fail Prettier at HEAD: never --write. Go TestPG: LUME_TEST_DATABASE_URL on command line only. Shell may run Node 24: use Node 22. govulncheck: run from backend/ only. npm ci removes the local expo-modules-jsi patch: reapply before a simulator build. Tests rendering skeletons must mock LoadingSkeleton.

## Next
Round 520: row 21 (food data API fixtures, offline, rate limit, partial data). Then row 22, 23 (first simulator and Maestro flows), 24 and so on. Row 31 last. Park any row past round 12 of its time box.