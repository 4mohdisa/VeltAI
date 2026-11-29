# Lume Loop Notes: Phase 4
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push or merge.

## ACTION FOR ISA
Not blocking. Before deploy: apply migrations 20261130000001_feedback_feature_rating.sql and 20261201000001_food_logs_user_food_name_idx.sql (quiet time). Pin Dockerfile Go patch. Choose LUME_DB_MAX_CONNS (default 10). Select storekit/Lume.storekit in the Xcode scheme. Approve LUME_GEMINI_SCAN_MODEL. Provide USDA_API_KEY and a daily budget for live food calls. Maestro install and sign in steps in OWNER_CHECKS_phase4.md.

## State (round 548)
BUILT: 1-6 (6b partial), 7-19 except 20, 14a, 21, 22, 24, 29. PARTIAL: 6b, 20, 25, 31. DIFFERENT: 23, 26-28, 30.
Last checkpoint 543 green: tsc 0; Jest 356 suites, 2,320 tests pass. Round 547: label scan double save fixed (targeted tests pass, full Jest not run).

## Next
Round 548: row 25, scan confirm uses the scan's own day (one component). Then DST and day boundary tests, unit and rounding, unicode and large input cap, export and deletion completeness. Time box 544 to 558, Parked at 556. Full Jest checkpoint at the loop's checkpoint round.

## Row 23 (DIFFERENT, time box closed)
Done: .maestro/row23_tabs.yaml; testIDs tab-index, tab-food, tab-gym.
Blocked: Maestro not installed (Isa); sign in needs +clerk_test address; seed users have no Clerk account; backend/.env points at role lume, missing on localhost:5432.
No further rounds unless Isa installs Maestro.

## Row 14a (BUILT, time box)
Chip wired to food, barcode, photo scan, gym, goals, streaks, AI, templates, notifications, export. HealthKit not wired.
Open: feature_rated analytics event; don't-ask-again; Ask me switch; npm run feedback script.

## Row 11 (BUILT, time box)
Parked: Settings switch, purpose strings, real provider, device steps.

## Row 22 (BUILT, scope gap)
Parked: coverage report, state matrix, en/es/fr parity extension, accessibility checks.

## Row 20 (PARTIAL)
Both scan clients hardcode gemini-2.5-flash (404 live). Parked after two follow-ups.

## Parked (fix only in its row)
- 25: scan confirm uses selected day (round 548, in progress); new food log whose first POST gets final 401 is not queued; quick add, label scan, saved meals, recipes use old day after midnight until foreground; a row can show twice if refresh beats server id, or stays doubled if server returns no id; queue.ts messages hardcoded English; queued quick add or label scan can vanish from Food tab until sync (not marked pending); label scan local row omits fibre; label scan stores grams even when unit is ml.
- 22: '+' logs unknown calories as 0; AFCD missing macros become 0; VoiceOver reads dash as nothing.
- 20: wire LUME_GEMINI_SCAN_MODEL in both clients; Gemini null or {} accepted; Claude client uses legacy model; AI_COSTS.md limit 40 vs code 20.
- 21: search 200 with no outside results when both sources fail; 429 shows generic barcode error; OFF values not range checked.
- 14a: chip counted behind reminders sheet; saved meals, recipes, morning brief not triggers; label scans counted as logging; large text wrap unchecked.
- 8: win back copy (Isa); cancelled plan opens winback; refunded plans show RevenueCat paywall; restore cancel error untested.
- 7: trial copy; Restore pressable during purchase; Subscribe during restore.
- 9: usage sentence (Isa copy); Apple signature and appAppleId unchecked (flag off).
- 19: gym sessions query misleads planner; profile insert repeated on food create.
- Docs (30): CONFIG.md prices; TESTFLIGHT.md and ENV_SHEET say one product (there are two). POST /api/food/quick-add has no app caller; backend route kept for old builds.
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
- Code: hardcoded strings; 243 console lines; two useApi; two near-copy export functions.
- Tests: 4 refetch and lifecycle gaps; react-test-renderer noise.
- Docs: Dockerfile golang:1.26-bookworm unpinned.
- Food tab '+' and unknown calories: see 22. Both search sources down shows no results: see 21.

## Blocked on Isa (do not retry)
Migration approvals (food delete, recipe order); integration paging; null context fix; null byte 400 guard; shared test helper; shared rate limiter or redirect guard; coverage scope; 403 vs 404 (403 kept); RevenueCat shared header; pool size. Copy: consent, win back, leaving, target weight, paywall terms, Terms free tier, retention usage message. Apple and RevenueCat: Retention access, sandbox, Apple sheet, 7c key, product IDs. Push and HealthKit: categories, switches, purpose strings, device steps. Store: age rating, demo account, URLs. Tooling: CI, E2E account. Confirm: scan body limit 24 MB; scan model approval. Dependencies: expo 56.0.24, expo-router 56.2.22, @clerk/clerk-expo 2.20.4, high npm findings. Throttle ruling: chip and Settings share one limit. Row 22 scope: keep BUILT or reopen. Live Gemini scan model 404: replacement approval (launch risk).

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
- Retention flag off. No food, body or workout values in analytics. Analytics and notifications off by default.
- Health: null when not granted.
- Snapshots by hand, never -u. Rows 16-17: rollback is forward fix only.
- Rate limits only through an existing limiter; none means park, headers only.
- Scan body limit 24 MB on scan routes, image 15 MB decoded.
- Unknown food figures show an en dash, never 0. Unknown calories may still be logged; stored 0 parked.
- Chip prompt recorded when shown, so ignored chips obey the daily limit.
- Live AI calls only in row 20, gated by LUME_TEST_LIVE_AI=1, max 30 a day.
- Isa forbids asking; open items are parked.
- Round 537: row 23 follow-up spent. Round 540: row 24 BUILT with mocks.
- Round 545: quick add save uses runOrQueue with one key; timeout no longer double saves.
- Round 547: label scan takes the same fix. One component per round.
- Round 548: loop rejected a multi-screen prompt; scan confirm fix cut to one component.

## Gotchas
Jest: full paths, --ci, output redirected, never -u. en.json and detail.tsx fail Prettier at HEAD: never --write. Go TestPG: LUME_TEST_DATABASE_URL on command line only. Use Node 22 (nvm use 22). govulncheck: run from backend/ only. npm ci removes the local expo-modules-jsi patch: reapply before a simulator build. Tests rendering skeletons must mock LoadingSkeleton. Live AI needs LUME_TEST_LIVE_AI=1. No typecheck script: use npx tsc --noEmit.