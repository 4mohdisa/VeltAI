# Lume Loop Notes: Phase 4 (round 1394)
Goal: every row BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push, merge, switch or run git. Owner steps: OWNER_CHECKS_phase4.md.
Rules: English only (es, fr untouched). Never action ask. Never prettier --write. Never jest -u. One follow-up per flagged task, then park. Prompts: up to 8 numbered steps (keep to 5 to be safe), up to 3 screens of one kind. Every prompt names loop/phase4 and ends DONE, CHECKED, BLOCKED, NEXT.

## Checkpoint
1394: checkpoint round requested by loop note (tsc and full app Jest, no file changes). Result recorded by the loop script.
1391: full Go -race run 50 ok, 0 failed. Jest 570 suites / 4,918 tests / 10 snapshots, lint 0, tsc 0.
Next scheduled checkpoint: 1400 (full Go -race and Jest).

## Row 31 exit
Clean bug-free rounds in a row: 0 of 10 (reset by 1386). Round 1393 (units property tests, no bug) counts as clean.
Bugs found: 1351, 1358, 1359, 1360, 1366, 1367, 1369, 1372 to 1377, 1383, 1384, 1386, 1389, 1390. All fixed except Not fixed.
Not counted: gate, render, closing check without a bug, refactor, wording, checkpoint, follow-up, read-only, comment, rejected prompt, safety cleanup.

## Status
All rows BUILT, none EXACT (Maestro not installed). Owner checks pending: 20, 23, 26, 27, 32. Row 31 PARTIAL. Simulator flows only in row 23 and soak rows.
The PUT saved-food route exists only on the local backend; deploy before the app ships (Isa).
Round 1392: Go saved-food create and update refuse over-limit and negative values (ValidateItemValues in decodeSaved). Test: TestSavedBounds.
Round 1393: src/__tests__/units.property.test.ts (10 seeded properties). No source change.

## Code notes
Owner guard: src/lib/ownerGuard.ts. Freeze: applyFreeze takes no day (always today), waits for server (mutations.ts). Freezes never queued. Freeze refund on same-day training in gymStore.ts. Close fallback: closeOrFallback(nav, fallbackPath) in src/lib/nav.ts.
402 paywall: onePaywallAtATime (src/lib/billing/upgradePrompt.ts). Restore: oneRestoreAtATime (src/lib/billing/restoreGuard.ts). Push guard: usePushOnce (src/lib/nav.ts).
Food writes: logMeal (queued), saveFoodLog (waits for server), saveFood, unsaveFood, editSavedFood (queued via runOrQueue). Queued edit folds into queued create for same dish. unsaveFood restores dish on refused delete.
Saved-food bounds: ENTRY_LIMITS in src/lib/food/entryLimits.ts via overEntryLimit. Go side covered.
Schedule saves queued offline (1381). Refused choices roll back only if still latest choice for that day (1386). Refused saves (4xx) roll back. runOrQueue uses a path's registered sender on first try.
Unit constants: src/lib/units.ts (LB_PER_KG for display, LB_TO_KG on server; typed values round trip). Go: energy.LbToKg, energy.InchToCm.
Migrations 20261205000001 and 20261205000002 (hosted not applied).

## Loop queue
Now: round 1394 checkpoint (tsc and full app Jest, no file changes).
Next: merge sendSavedDelete and sendDelete into one helper (404 counts as deleted). Then checkpoint at 1400 (full Go -race and Jest).
Refactor (not counted): goBackOrHome in GlassButtons.tsx repeats closeOrFallback; log-session.tsx and muscles.tsx inline copies; five freeze duplicates; freezeDate and frozenDates both store the freeze day; createTemplate has no idempotency key.

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec 2026. Run one live scan, rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro. Set a +clerk_test E2E_EMAIL.
3. Apple, RevenueCat and hosted steps: OWNER_CHECKS_phase4.md.
4. Hosted migrations 20261205000001 and 20261205000002: run the check query in OWNER_CHECKS_phase4.md section 6 first, then apply.
5. Deploy the backend with the new saved-food PUT route and limits before the app ships.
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
16. Quick add after a successful log: close to Food tab, or stay open (double log risk)?
17. New recipe saved with nothing behind it: recipes list (/food/meals, current) or Food tab?

## Blocked on Isa (do not retry)
gymSession.unitKg always says kg (needs en-only key). Comma in whole-number mode. Muscle volume unit label. Bodyweight reps in volume. es and fr plannedSetsWeight space. Weight with no unit. Gym leave alert status-read failure. Delete workout control. Offline freeze behaviour. es and fr gym.freeze.failed. Lb label for gym value box. Whether launch needs a way to delete a workout. Saved-food Idempotency-Key migration. Quick add stay-open after log with nothing behind. New recipe destination. Hosted unit migrations.

## Not fixed (spotted)
Expo export. Plan uses UTC when zone unreadable. Many files fail prettier --check. Stale comment in gymStreakStripFootnote.render.test.tsx. Recents on recipe screen only cover selected day. Lb celebration shows one decimal, kg whole kg. Shared expo-router mock in render/setup.ts has no useNavigation. Go 'active' not in app ActivityLevel. Stored mixed-unit muscle totals wrong until rebuilt. 76 suites print console output. planned_weight_unit is on template_exercises, not gym_exercises. createTemplate has no idempotency key. Offline toast on schedule uses labelScan.savedOffline (shared key rejected: needs es/fr). Editing a saved dish is local only if the PUT fails. sendSavedDelete and sendDelete near copies. saved-food serving_size has no upper bound on the server. 65 old .bak files in /tmp (not ours, leave alone).

## Parked
Gym leave alert Save during finish check (not a real bug). Detail sheet active flag (cannot prove). Row 23 simulator runs. Nested RN-screens dedupe. Scan pipeline hunt. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. 49 id::text queries. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa). es and fr text, null quiet hours, 0 kcal rule, formatGrams, server limits, 403 source. restore and useExportShare build the same busy and stale guard.

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female). Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Stale data: check queueSession() === session before any toast or navigation after a write. Double tap guard: ownerGuard. Whole-number mode reads a comma as thousands separator. A test importing React Native must be *.render.test.tsx. Tests go in src/__tests__, never src/app. Jev signals advisory only. Unsent saves kept after expired session. Refactors and safety cleanups do not count toward Row 31. Repeated report on one task: park and move on. kgPerLb in gym/schedule.go kept on purpose. Freezing fails offline instead of queueing. Freeze takes no day, always today. Saved-food create queued even though backend ignores Idempotency-Key. Food and recipe screens with nothing behind them fall back to /(tabs)/food or /food/meals. Schedule saves queue offline like food logs. Edited saved dish goes through PUT and is queued on transient failure; refused edit keeps old dish and shows error. Refused saved-food delete restores dish with error toast. Shared offline toast key rejected: needs es and fr, against English only override. Round 1393: units property tests; LB factor gap closed as harmless for typed values up to 1,500 lb. Round 1394: checkpoint chosen (candidate 1) over refactor and bound, per loop note.

Gotchas: Node 22 at ~/.nvm/versions/node/v22.23.5/bin. Jest --ci only, inside perl alarm, never -u, TZ Australia/Adelaide. Read branch from .git/HEAD; never run git. Do not run prettier --write. Go DB: postgres://localhost:5432/lume_test_local?sslmode=disable, use -count=1. Source-grep tests break on refactors. Prove each new test by removing its fix first. Clear Linking.openURL spy before asserting. zsh: use ${=VAR} to split lists. jest.mock factories can only reference variables named mock*. When proving a date fix, shift with addDays(todayISO()).