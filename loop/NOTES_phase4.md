# Lume Loop Notes: Phase 4 (round 1397)
Goal: every row BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push, merge, switch or run git. Owner steps: OWNER_CHECKS_phase4.md.
Rules: English only (es, fr untouched). Never action ask. Never prettier --write. Never jest -u. One follow-up per flagged task, then park. Prompts: up to 8 steps, up to 3 screens of one kind. Every prompt names loop/phase4 and ends DONE, CHECKED, BLOCKED, NEXT.

## Checkpoint
1391: Go -race 50 ok. Jest 571 suites, 4,928 tests, 10 snapshots. Lint 0, tsc 0.
Next checkpoint: 1400 (full Go -race and Jest).

## Row 31 exit
Clean bug-free rounds in a row: 0 of 10. Round 1393 (units property tests) counted clean. Reset at 1396 (serving_size bound was a real bug).
Bugs found: 1351, 1358, 1359, 1360, 1366, 1367, 1369, 1372 to 1377, 1383, 1384, 1386, 1389, 1390, 1396. All fixed except Not fixed.
Not counted: gate, render, closing check without a bug, refactor, wording, checkpoint, follow-up, read-only, comment, rejected prompt, safety cleanup.

## Status
All rows BUILT, none EXACT (Maestro not installed). Owner checks pending: 20, 23, 26, 27, 32. Row 31 PARTIAL. Simulator flows only in row 23 and soak rows.
The saved-food PUT route and bounds exist only on the local backend; deploy before the app ships (Isa).

## Code notes
Owner guard: src/lib/ownerGuard.ts. Freeze: applyFreeze takes no day, waits for server. Freezes never queued. Close fallback: closeOrFallback in src/lib/nav.ts.
402 paywall: onePaywallAtATime (src/lib/billing/upgradePrompt.ts). Restore: oneRestoreAtATime (src/lib/billing/restoreGuard.ts). Push guard: usePushOnce (src/lib/nav.ts).
Food writes: logMeal queued, saveFoodLog waits for server, saveFood, unsaveFood, editSavedFood queued via runOrQueue. One sendDelete helper in mutations.ts (404 counts as deleted).
Saved-food bounds: ENTRY_LIMITS in src/lib/food/entryLimits.ts. Go: ValidateItemValues in decodeSaved, serving_size now checked (1396).
Schedule saves queued offline (1381). Refused choices roll back only if still latest (1386, 1387). runOrQueue uses a path's registered sender on first try.
Unit constants: src/lib/units.ts (LB_PER_KG for display, LB_TO_KG on server). Go: energy.LbToKg, energy.InchToCm.
Migrations 20261205000001 and 20261205000002 (hosted not applied).

## Loop queue
Now: round 1397 name the serving_size field in the saved-food bound error (server).
Next: checkpoint at 1400 (full Go -race and Jest).
Refactor (not counted): goBackOrHome repeats closeOrFallback; log-session.tsx and muscles.tsx inline copies; five freeze duplicates; freezeDate and frozenDates both store the freeze day; createTemplate has no idempotency key.

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec 2026. Run one live scan, rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro. Set a +clerk_test E2E_EMAIL.
3. Apple, RevenueCat and hosted steps: OWNER_CHECKS_phase4.md.
4. Hosted migrations 20261205000001 and 20261205000002: run the check query in OWNER_CHECKS_phase4.md section 6 first, then apply.
5. Deploy the backend (saved-food PUT route, limits, serving_size bound) before the app ships.
6. Project Prettier config.
7. Approve removing unused settings.privacyDetails.exportSubject from en, es, fr.
8. Approve or refuse a unique Idempotency-Key on saved_foods (new migration).
9. Decide Go 'active' activity level: add to app or remove from Go.
10. Confirm paste readings: '1,234.5'=1234.5; '0,500'=0.5; '1.234,5'=1234.5; '1.234' stays 1.234; '12.345,678' refused at 6 chars.
11. Confirm freezing should fail offline (current behaviour kept).
12. Items 10 to 19: see Blocked on Isa.
13. Is a streak or freeze change from another device shown only after pull-to-refresh or relaunch acceptable?
14. Freeze sheet: is a reason line for disabled Done wanted? (needs en string)
15. Schedule saves queue offline like food logs (1381). Confirm, or revert to rollback.
16. Quick add after a successful log: close to Food tab, or stay open?
17. New recipe saved with nothing behind it: recipes list (/food/meals) or Food tab?

## Blocked on Isa (do not retry)
gymSession.unitKg always says kg (needs en-only key). Comma in whole-number mode. Muscle volume unit label. Bodyweight reps in volume. Weight with no unit. Gym leave alert status-read failure. Delete workout control. Offline freeze behaviour. Lb label for gym value box. Whether launch needs a way to delete a workout. Saved-food Idempotency-Key migration. Quick add stay-open after log with nothing behind. New recipe destination. Hosted unit migrations.

## Not fixed (spotted)
Expo export. Plan uses UTC when zone unreadable. Many files fail prettier --check. Stale comment in gymStreakStripFootnote.render.test.tsx. Recents on recipe screen only cover selected day. Lb celebration shows one decimal, kg whole kg. Shared expo-router mock in render/setup.ts has no useNavigation. Go 'active' not in app ActivityLevel. Stored mixed-unit muscle totals wrong until rebuilt. 76 suites print console output. planned_weight_unit on template_exercises, not gym_exercises. createTemplate has no idempotency key. Offline toast on schedule uses labelScan.savedOffline (shared key rejected: needs es/fr). Editing a saved dish is local only if the PUT fails. Negative serving_size refused on edit: older saved rows with negative values would now fail to save (parked, owner decision). Saved-food delete test prints gesture-handler worklets warning. Error for serving_size names quantity (round 1397 fixing). 65 old .bak files in /tmp (not ours, leave alone).

## Parked
Gym leave alert Save during finish check (not a real bug). Detail sheet active flag (cannot prove). Row 23 simulator runs. Nested RN-screens dedupe. Scan pipeline hunt. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. 49 id::text queries. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa). es and fr text, null quiet hours, 0 kcal rule, formatGrams, server limits, 403 source. restore and useExportShare build the same busy and stale guard.

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female). Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Stale data: check queueSession() === session before any toast or navigation after a write. Double tap guard: ownerGuard. Whole-number mode reads a comma as thousands separator. A test importing React Native must be *.render.test.tsx. Tests go in src/__tests__, never src/app. Jev signals advisory only. Unsent saves kept after expired session. Refactors and safety cleanups do not count toward Row 31. Repeated report on one task: park and move on. kgPerLb in gym/schedule.go kept on purpose. Freezing fails offline. Freeze takes no day, always today. Saved-food create queued though backend ignores Idempotency-Key. Food and recipe screens with nothing behind them fall back to /(tabs)/food or /food/meals. Schedule saves queue offline. Edited saved dish goes through PUT and is queued on transient failure; refused edit keeps old dish and shows error. Refused saved-food delete restores dish with error toast. Shared offline toast key rejected (needs es and fr). Round 1393: LB factor gap harmless up to 1,500 lb. Round 1394: checkpoint. Round 1395: delete senders merged into sendDelete. Round 1396: serving_size bound added (real server gap, Row 31). Round 1397: name the field in that error.

Gotchas: Node 22 at ~/.nvm/versions/node/v22.23.5/bin. Jest --ci only, inside perl alarm, never -u, TZ Australia/Adelaide. Read branch from .git/HEAD; never run git. Do not run prettier --write. Go DB: postgres://localhost:5432/lume_test_local?sslmode=disable, use -count=1. Source-grep tests break on refactors. Prove each new test by removing its fix first. Clear Linking.openURL spy before asserting. zsh: use ${=VAR} to split lists. jest.mock factories can only reference variables named mock*. A new backend route must be added to tests/authz_routes_test.go.