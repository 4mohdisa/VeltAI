# Lume Loop Notes: Phase 4 (round 1400)
Goal: every row BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never run git. Owner steps: OWNER_CHECKS_phase4.md.
Rules: English only (es, fr untouched). Never action ask. Never prettier --write. Never jest -u. One follow-up per flagged task, then park. Prompts end DONE, CHECKED, BLOCKED, NEXT. Max 8 numbered steps per prompt.

## Checkpoint
Last full gates 1391: Go -race 50 ok; Jest 571 suites, 4,928 tests; lint 0; tsc 0.
Next: 1400 (full Go -race, Jest, tsc, lint).

## Row 31 exit
Clean rounds in a row: 0 of 10. Round 1393 counted clean. Reset at 1396, 1397, 1398, 1399.
Bugs fixed: 1351, 1358-1360, 1366-1367, 1369, 1372-1377, 1383-1384, 1386, 1389-1390, 1396-1399.
Not counted: gates, renders, refactors, wording, checkpoints, follow-ups, read-only, rejected prompts.

## Status
All rows BUILT, none EXACT (Maestro not installed). Owner checks pending: 20, 23, 26, 27, 32. Row 31 PARTIAL. Simulator flows only in row 23 and soak rows.
Saved-food PUT route, bounds and field-named refusal messages exist only on the local backend. Deploy before the app ships (Isa).

## Code notes
Owner guard: src/lib/ownerGuard.ts. Freeze: applyFreeze takes no day, waits for server. Close: closeOrFallback in src/lib/nav.ts.
402 paywall: onePaywallAtATime (src/lib/billing/upgradePrompt.ts). Restore: oneRestoreAtATime (src/lib/billing/restoreGuard.ts). Push guard: usePushOnce (src/lib/nav.ts).
Food writes: logMeal, saveFood, unsaveFood, editSavedFood queued via runOrQueue. saveFoodLog waits for server. One sendDelete in mutations.ts (404 = deleted).
Limits: ENTRY_LIMITS in src/lib/food/entryLimits.ts, min 0 for every field, max 20000 kcal and grams, 2000 macros and fibre. Shared fixture backend/tests/fixtures/entry_limits.json, checked by src/__tests__/entryLimitsFixture.test.ts and backend/tests/food/entry_limits_fixture_test.go. Go: ValidateItemValues(quantityField) names the field; decodeSaved checks serving_size.
Schedule saves queue offline (1381). Units: src/lib/units.ts (LB_PER_KG, LB_TO_KG). Go: energy.LbToKg, energy.InchToCm.
Migrations 20261205000001 and 20261205000002 (hosted not applied).

## Loop queue
Now: 1400 checkpoint.
Next: bug hunt, compare backend/internal/recipes validation (recipes and saved meals) with app limits in entryLimits.ts. Read first, fix only a real mismatch.
Refactor (not counted): merge sendSavedDelete and sendDelete (404 = deleted); goBackOrHome repeats closeOrFallback; log-session.tsx and muscles.tsx inline copies; five freeze duplicates; freezeDate and frozenDates store the same day.

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec 2026. Run one live scan, rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro. Set a +clerk_test E2E_EMAIL.
3. Apple, RevenueCat and hosted steps: OWNER_CHECKS_phase4.md.
4. Hosted migrations 20261205000001 and 20261205000002: run the check query in OWNER_CHECKS_phase4.md section 6 first.
5. Deploy the backend (saved-food PUT, limits, serving_size bound, field messages, negative floor) before the app ships.
6. Project Prettier config.
7. Approve removing unused settings.privacyDetails.exportSubject from en, es, fr.
8. Approve or refuse a unique Idempotency-Key on saved_foods.
9. Decide Go 'active' activity level: add to app or remove from Go.
10. Confirm paste readings: '1,234.5'=1234.5; '0,500'=0.5; '1.234,5'=1234.5; '1.234' stays 1.234; '12.345,678' refused at 6 chars.
11. Confirm freezing should fail offline (current behaviour kept).
12. Items 10 to 19 in Blocked on Isa.
13. Is a streak or freeze change from another device shown only after pull-to-refresh or relaunch acceptable?
14. Freeze sheet: is a reason line for disabled Done wanted? (needs en string)
15. Schedule saves queue offline (1381). Confirm, or revert.
16. Quick add after a successful log: close to Food tab, or stay open?
17. New recipe saved with nothing behind it: recipes list or Food tab?

## Blocked on Isa (do not retry)
gymSession.unitKg always says kg (needs en-only key). Comma in whole-number mode. Muscle volume unit label. Bodyweight reps in volume. Weight with no unit. Gym leave alert status-read failure. Delete workout control. Offline freeze behaviour. Lb label for gym value box. Whether launch needs a way to delete a workout. Saved-food Idempotency-Key migration. Quick add stay-open. New recipe destination. Hosted unit migrations.

## Not fixed (spotted)
Negative entry shows labelScan.amountTooLarge ('too large'), wrong wording; needs new en string, users cannot type negatives. Expo export. Plan uses UTC when zone unreadable. Many files fail prettier --check. Stale comment in gymStreakStripFootnote.render.test.tsx. Recents on recipe screen only cover selected day. Lb celebration shows one decimal, kg whole kg. Shared expo-router mock in render/setup.ts has no useNavigation. Go 'active' not in app ActivityLevel. Stored mixed-unit muscle totals wrong until rebuilt. 76 suites print console output. planned_weight_unit on template_exercises, not gym_exercises. createTemplate has no idempotency key. Offline toast on schedule uses labelScan.savedOffline (shared key needs es/fr). Saved-food delete test prints gesture-handler worklets warning. 65 old .bak files in /tmp (not ours, leave alone).

## Parked
Gym leave alert Save during finish check. Detail sheet active flag. Row 23 simulator runs. Nested RN-screens dedupe. Scan pipeline hunt. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. 49 id::text queries. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa). es and fr text. null quiet hours. 0 kcal rule. formatGrams. 403 source. restore and useExportShare share the same busy guard.

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female). Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Check queueSession() === session before any toast or navigation after a write. Whole-number mode reads a comma as thousands separator. A test importing React Native must be *.render.test.tsx. Tests go in src/__tests__, never src/app. Jev advisory only. Unsent saves kept after expired session. Refactors and safety cleanups do not count toward Row 31. Repeated report on one task: park and move on. kgPerLb in gym/schedule.go kept on purpose. Freezing fails offline; takes no day. Saved-food create queued though backend ignores Idempotency-Key. Schedule saves queue offline. Edited saved dish goes through PUT, queued on transient failure; refused edit keeps old dish and shows error. Refused saved-food delete restores dish with error toast. Round 1393: LB factor gap harmless up to 1,500 lb. Round 1398: serving_size and quantity refusals name their field; counted as a fix, not clean. Round 1399: negative floor added to app to match server; counted as a fix, not clean.

Gotchas: Node 22 at ~/.nvm/versions/node/v22.23.5/bin. Jest --ci inside perl alarm, never -u, TZ Australia/Adelaide. Read branch from .git/HEAD; never run git. Do not run prettier --write. Go DB: postgres://localhost:5432/lume_test_local?sslmode=disable, use -count=1. Source-grep tests break on refactors. Prove each new test by removing its fix first. Clear Linking.openURL spy before asserting. zsh: ${=VAR} splits lists. jest.mock factories reference only mock* variables. A new backend route must be added to tests/authz_routes_test.go.