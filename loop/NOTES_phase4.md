# Lume Loop Notes: Phase 4
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push or merge.

## ACTION FOR ISA
Not blocking. Before deploy: apply migrations 20261130000001_feedback_feature_rating.sql and 20261201000001_food_logs_user_food_name_idx.sql (quiet time). Pin Dockerfile Go patch. Choose LUME_DB_MAX_CONNS (default 10). Select storekit/Lume.storekit in the Xcode scheme. Approve LUME_GEMINI_SCAN_MODEL. USDA_API_KEY and a daily budget for live food calls. Maestro sign in steps in OWNER_CHECKS_phase4.md.

## State (round 535)
BUILT: 1-6 (6b partial), 7, 8, 9, 10-19, 14a (time box), 21, 22 (scope gap parked), 29. Phase 3 rows 6, 13, 14, 15 BUILT.
PARTIAL: 6b, 20, 31. DIFFERENT: 23-28, 30.
Rows 16 and 18: BUILT by evidence.
Last checkpoint 532: tsc 0; Jest 352 suites, 2,242 tests. Chip change (rounds 532-533) in full run during round 534.

## Next
Round 534: full checkpoint (tsc and Jest into /tmp/lume_r534), one follow-up at most. Then row 23 (first simulator and Maestro flows: chip look, every tab, Phase 4 flows), 24 and so on. Row 31 last. Park any row past its time box.

## Row 22 (BUILT, scope gap)
Done: search, recipe and detail sheet show a dash for unknown figures.
Parked: coverage report, screen state matrix, en/es/fr parity extension, accessibility checks. Isa to rule (OWNER_CHECKS_phase4.md).

## Row 14a (BUILT, time box)
Chip wired to food, barcode, photo scan, gym, goals, streaks, AI, templates, notifications, export. HealthKit not wired (row 11 has no screens yet). Settings rating limit shared with chip: Isa ruling pending.

## Row 20 (PARTIAL)
Both scan clients hardcode gemini-2.5-flash (404 live). Parked after two follow-ups.

## Parked (fix only in its row)
- 22: quick add '+' logs unknown calories as 0; Australian food table turns missing macros into 0; VoiceOver reads the dash as nothing.
- 20: wire LUME_GEMINI_SCAN_MODEL in both clients; Gemini null or {} accepted; Claude client uses legacy model; AI_COSTS.md limit 40 vs code 20; Anthropic live test needs LUME_TEST_ANTHROPIC_API_KEY (Isa).
- 21: AFCD turns missing macros into 0; search 200 with no outside results when both sources fail; 429 shows generic barcode error; OFF values not range checked.
- 14a: feature_rated analytics; don't-ask-again; Ask me switch; npm run feedback; chip counted behind reminders sheet; saved meals, recipes, morning brief not triggers; label scans counted as logging; large text wrap unchecked.
- 8: win back copy (Isa); cancelled plan opens winback; refunded plans show RevenueCat paywall; restore cancel error untested.
- 7: trial copy; Restore pressable during purchase; Subscribe during restore.
- 9: usage sentence (Isa copy); Apple signature and appAppleId unchecked (flag off).
- 19: gym sessions query misleads planner; profile insert repeated on food create.
- Docs (30): CONFIG.md prices; TESTFLIGHT.md and ENV_SHEET say one product (there are two); OWNER_CHECKS says StoreKit file still needed.
- Debug: null context; retry drops fields. Food: scan log delete FK; saved food skips nutrition checks.
- Gym: exercise POST 200 not 201; session PATCH accepts future date and negative duration.
- Goals: weight_goal, activity_level, source unchecked. Recipes: random UUID order; PATCH and meal_type unchecked.
- Integrations: sync caps 50/25; expired token 502. Legal: web legal lacks push, Sentry, PostHog.
- Push: DELETE after 401; stale tokens. Schedules: meal median across midnight; quiet hours.
- RevenueCat ignores PAUSED, EXTENDED, NON_RENEWING, TEMPORARY.
- Backend: 49 id::text queries; schedule sorts before LIMIT 30; swallowed errors; no long text cap.
- Scan: HEIC and WebP skip bitmap check; corrupt files with valid signature reach Gemini.
- Security: rate limits untested in report; redirect test records unfixed behaviour.
- Npm: 39 findings left. Migrations: schema test skips columns; no CONCURRENTLY guard.
- Code: hardcoded strings; 243 console lines; two useApi; two near copy export functions (profile/index.tsx, privacy.tsx); verify lints src and scripts only.
- Tests: 4 refetch and lifecycle gaps; react-test-renderer noise.
- Docs: Dockerfile golang:1.26-bookworm unpinned.

## Blocked on Isa (do not retry)
Migration approvals (food delete, recipe order); integration paging; null context fix; null byte 400 guard; shared test helper; shared rate limiter or redirect guard; coverage scope; 403 vs 404 (403 kept); RevenueCat shared header; pool size. Copy: consent, win back, leaving, target weight, paywall terms, Terms free tier, retention usage message. Apple and RevenueCat: Retention access, sandbox, Apple sheet, 7c key. Push and HealthKit: categories, switches, purpose strings, device steps. Store: age rating, demo account, URLs. Tooling: CI, E2E account. Confirm: scan body limit 24 MB; scan model approval. Dependencies: expo 56.0.24, expo-router 56.2.22, @clerk/clerk-expo 2.20.4, high npm findings. Throttle ruling: chip and Settings share one limit (chip ignored uses the rating limit). Row 22 scope: keep BUILT or reopen. Live Gemini scan model 404: replacement model approval (launch risk).

## Protected
src/lib/mock/data.ts, src/__tests__/helpers/useApiHarness.ts, ios/, listSessions defaults in src/lib/api.ts, backend/tests/scan/learning_store_pg_test.go, foodDays.test.ts (add branches only), loop files, .claude/settings.json, storekit/. Existing migrations are never edited.

## Decisions (never delete)
- Local Postgres and sandbox keys only. Deploys are Isa's.
- English only at launch (Isa override, 25 Nov). es and fr untouched. Parity: es and fr must have no keys missing from en. New strings en only, listed in localeParity.test.ts.
- Onboarding: target optional; Continue never disabled; calorie floor 1500 (1200 female).
- 402 opens /onboarding/paywall via paywallHref in nav.ts.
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
- Row 19 BUILT with default pool size 10.
- Live AI calls only in row 20, gated by LUME_TEST_LIVE_AI=1, max 30 a day.
- Unknown food figures show an en dash, never 0. Unknown calories may still be logged; stored 0 parked.
- Row 22 closed BUILT (time box). Row 14a closed BUILT (time box, round 533).
- Chip prompt recorded when shown, so ignored chips obey the daily limit.
- Rounds 531-535: Jev said ask or run; kept run. Isa forbids asking; open items are parked.

## Gotchas
Jest: full paths, --ci, output redirected, never -u. en.json and detail.tsx fail Prettier at HEAD: never --write. Go TestPG: LUME_TEST_DATABASE_URL on command line only. Use Node 22 (nvm use 22). govulncheck: run from backend/ only. npm ci removes the local expo-modules-jsi patch: reapply before a simulator build. Tests rendering skeletons must mock LoadingSkeleton. Live AI needs LUME_TEST_LIVE_AI=1. No typecheck script: use npx tsc --noEmit.