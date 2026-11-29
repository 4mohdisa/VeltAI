# Lume Loop Notes: Phase 4
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push or merge.

## ACTION FOR ISA
Not blocking. Before deploy: apply migrations 20261130000001_feedback_feature_rating.sql and 20261201000001_food_logs_user_food_name_idx.sql (quiet time). Pin Dockerfile Go patch. Choose LUME_DB_MAX_CONNS (default 10). Select storekit/Lume.storekit in the Xcode scheme. Approve LUME_GEMINI_SCAN_MODEL. Provide USDA_API_KEY and a daily budget for live food calls. Maestro install and sign in steps in OWNER_CHECKS_phase4.md.

## State (round 543)
BUILT: 1-6 (6b partial), 7, 8, 9, 10-19, 14a, 21, 22, 24, 29. PARTIAL: 6b, 20, 31. DIFFERENT: 23, 25-28, 30.
Row 24 done with mocks (failure injection). Shared code changed: api.ts, queue.ts, foodStore.ts, mutations.ts, _layout.tsx.
Checkpoint 539 green: tsc 0; Jest 354 suites, 2,290 tests pass.
Rounds 541 and 542 full Jest results were never reported. Round 543 reruns the checkpoint.

## Next
Round 544: act on checkpoint result. If green, row 25 (data integrity). If red and fixed, continue. If red and not fixed after two attempts, park with reason and start row 25.

## Row 23 (DIFFERENT, time box 536 to 550)
Done: .maestro/row23_tabs.yaml; testIDs tab-index, tab-food, tab-gym.
Follow-up used (round 537). No further rounds unless Isa installs Maestro.
Blocked: Maestro not installed (Isa); sign in needs +clerk_test address; seed users have no Clerk account; backend/.env points at role lume, missing on localhost:5432.
Port 8080 server predates recent backend work and uses 55432. Do not use it for flows.
Park Maestro run and chip screenshot at round 548 if still blocked.

## Row 14a (BUILT, time box)
Chip wired to food, barcode, photo scan, gym, goals, streaks, AI, templates, notifications, export. HealthKit not wired.
Gaps: streaks recorded only on freeze; goals only in savePlan; applyFreeze records before server sync.
Open: feature_rated analytics event; don't-ask-again; Ask me switch; npm run feedback script.

## Row 11 (BUILT, time box)
Parked: Settings switch, purpose strings, real provider, device steps.

## Row 22 (BUILT, scope gap)
Done: search, recipe and detail sheet show a dash for unknown figures.
Parked: coverage report, state matrix, en/es/fr parity extension, accessibility checks.

## Row 20 (PARTIAL)
Both scan clients hardcode gemini-2.5-flash (404 live). Parked after two follow-ups.

## Parked (fix only in its row)
- 24: new food log whose first POST gets final 401 is not queued; quick add and label scan send plain POST then queued POST (duplicate risk on timeout); scan confirm uses selected day not scanned row day; quick add, label scan, saved meals, recipes move to new day only on foreground; row can show twice if refresh beats server id; create with no id leaves local row; queue failure messages hardcoded English.
- 22: '+' logs unknown calories as 0; AFCD missing macros become 0; VoiceOver reads dash as nothing.
- 20: wire LUME_GEMINI_SCAN_MODEL in both clients; Gemini null or {} accepted; Claude client uses legacy model; AI_COSTS.md limit 40 vs code 20.
- 21: search 200 with no outside results when both sources fail; 429 shows generic barcode error; OFF values not range checked.
- 14a: chip counted behind reminders sheet; saved meals, recipes, morning brief not triggers; label scans counted as logging; large text wrap unchecked.
- 8: win back copy (Isa); cancelled plan opens winback; refunded plans show RevenueCat paywall; restore cancel error untested.
- 7: trial copy; Restore pressable during purchase; Subscribe during restore.
- 9: usage sentence (Isa copy); Apple signature and appAppleId unchecked (flag off).
- 19: gym sessions query misleads planner; profile insert repeated on food create.
- Docs (30): CONFIG.md prices; TESTFLIGHT.md and ENV_SHEET say one product (there are two).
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
- Round 537: one follow-up allowed for row 23, now spent.
- Round 540: row 24 with mocks, BUILT. Row 23 still blocked on Maestro.
- Rounds 541 to 543: full Jest checkpoint before row 25, because shared code changed in row 24.
- Prompts max 8 numbered steps (Isa override 26 Nov). Round 543 prompt used 5 steps after a rejected 7-step prompt.

## Gotchas
Jest: full paths, --ci, output redirected, never -u. en.json and detail.tsx fail Prettier at HEAD: never --write. Go TestPG: LUME_TEST_DATABASE_URL on command line only. Use Node 22 (nvm use 22). govulncheck: run from backend/ only. npm ci removes the local expo-modules-jsi patch: reapply before a simulator build. Tests rendering skeletons must mock LoadingSkeleton. Live AI needs LUME_TEST_LIVE_AI=1. No typecheck script: use npx tsc --noEmit.