# Lume Loop Notes: Phase 4 (round 1407)
Goal: every row BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never run git. Owner steps: OWNER_CHECKS_phase4.md.
Rules: English only (es, fr untouched). Never action ask. Never prettier --write. Never jest -u. One follow-up per flagged task, then park. Prompts end DONE, CHECKED, BLOCKED, NEXT. Max 5 numbered steps per prompt (script cap). Name loop/phase4 as the only branch.

## Checkpoint
Last full gates 1400: tsc 0; Jest 572 suites, 4,936 tests; Go -race 50 ok; ESLint 0. Next full gates: 1410.

## Row 31 exit
Clean rounds in a row: 0 of 10. Round 1393 counted clean. Reset at 1396. Round 1403 rejected before it ran (counts for nothing). Rounds 1404, 1405, 1406 were fixes, not clean.

## Status
All rows BUILT, none EXACT (Maestro not installed). Owner checks pending: 20, 23, 26, 27, 32. Row 31 PARTIAL. Simulator flows only in row 23 and soak rows.
Saved-food PUT, bounds and field refusals exist only on the local backend. Deploy before ship (Isa).

## Code notes
Owner guard: src/lib/ownerGuard.ts. Freeze takes no day, waits for server. closeOrFallback: src/lib/nav.ts. onePaywallAtATime: src/lib/billing/upgradePrompt.ts. oneRestoreAtATime: src/lib/billing/restoreGuard.ts. usePushOnce: src/lib/nav.ts.
Food writes via runOrQueue (logMeal, saveFood, unsaveFood, editSavedFood). One sendDelete in mutations.ts (404 = deleted).
ENTRY_LIMITS and entryLimitMessage: src/lib/food/entryLimits.ts. Fixture: backend/tests/fixtures/entry_limits.json. New Recipe refuses ingredient grams over 20,000 (round 1406).
Units: src/lib/units.ts. Go: energy.LbToKg, energy.InchToCm.
Migrations 20261205000001 and 20261205000002 (hosted not applied).

## Loop queue
Now: createTemplate duplicate write on retry (app side).
Next: merge sendSavedDelete and sendDelete (refactor, not counted).
Refactors (not counted): goBackOrHome, log-session and muscles inline copies, five freeze duplicates, freezeDate vs frozenDates.

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec 2026. Run one live scan, rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro. Set a +clerk_test E2E_EMAIL.
3. Apple, RevenueCat and hosted steps: OWNER_CHECKS_phase4.md.
4. Hosted migrations: run the check query in OWNER_CHECKS_phase4.md section 6 first.
5. Deploy backend (saved-food PUT, limits, bounds, field messages, negative floor) before the app ships.
6. Project Prettier config. 7. Approve removing settings.privacyDetails.exportSubject (en, es, fr).
8. Approve or refuse unique Idempotency-Key on saved_foods. 9. Go 'active' activity level: add to app or remove.
10. Confirm paste readings: '1,234.5'=1234.5; '0,500'=0.5; '1.234,5'=1234.5; '1.234' stays 1.234; '12.345,678' refused.
11. Confirm freezing should fail offline. 12. Items 10 to 19 in Blocked on Isa.
13. Streak or freeze change from another device shows after pull-to-refresh or relaunch: acceptable?
14. Freeze sheet reason line for disabled Done? (needs en string).
15. Schedule saves queue offline (1381). Confirm or revert.
16. Quick add after log: close to Food tab or stay open?
17. New recipe saved with nothing behind it: recipes list or Food tab?
18. Server bound for recipe and saved-meal logs: (a) check scaled rows at log time, or (b) bound items at create.

## Blocked on Isa (do not retry)
gymSession.unitKg always says kg (needs en-only key). Comma in whole-number mode. Muscle volume unit label. Bodyweight reps in volume. Weight with no unit. Gym leave alert status-read failure. Delete workout control. Offline freeze behaviour. Lb label for gym value box. Delete workout at launch. Saved-food Idempotency-Key. Quick add stay-open. New recipe destination. Hosted unit migrations. Server bound for recipe and saved-meal logs. Negative food entry wording: es and fr for labelScan.amountNegative.

## Not fixed (spotted)
Value not a number shows 'too large'. Expo export. Plan uses UTC when zone unreadable. Many files fail prettier --check. Stale comment in gymStreakStripFootnote.render.test.tsx. Recents on recipe screen only cover selected day. Lb celebration one decimal, kg whole kg. Shared expo-router mock in render/setup.ts lacks useNavigation. Stored mixed-unit muscle totals wrong until rebuilt. 76 suites print console output. planned_weight_unit on template_exercises, not gym_exercises. Saved-food delete test prints worklets warning. PHASE4_ROWS.md log jumps 1277 to 1404. loop/NOTES_phase4.md stale from 1395. 65 old .bak files in /tmp (not ours, leave alone).

## Parked
Gym leave alert Save during finish check. Detail sheet active flag. Row 23 simulator runs. Nested RN-screens dedupe. Scan pipeline hunt. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. 49 id::text queries. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa). es and fr text. null quiet hours. 0 kcal rule. formatGrams. 403 source. restore and useExportShare share busy guard.

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female). Deletion: Clerk first, then rows; Clerk 404 = deleted. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Check queueSession() === session before toast or navigation after a write. Whole-number mode reads a comma as thousands separator. Tests importing React Native must be *.render.test.tsx. Tests go in src/__tests__, never src/app. Jev advisory only. Unsent saves kept after expired session. Refactors and safety cleanups do not count toward Row 31. Repeated report on one task: park and move on. kgPerLb in gym/schedule.go kept on purpose. Freezing fails offline; takes no day. Saved-food create queued though backend ignores Idempotency-Key. Edited saved dish goes through PUT, queued on transient failure. Refused saved-food delete restores dish with error toast. Round 1393: LB factor gap harmless up to 1,500 lb. Rounds 1398, 1399, 1404, 1405: fixes, not clean. Round 1402: server bound parked for Isa. Round 1406: createTemplate fix chosen over sendSavedDelete merge. Round 1407: prompt rewritten to 5 steps after script rejection.

Gotchas: Node 22 at ~/.nvm/versions/node/v22.23.5/bin. Jest --ci inside perl alarm, never -u, TZ Australia/Adelaide. Read branch from .git/HEAD; never run git. Do not run prettier --write. Go DB: postgres://localhost:5432/lume_test_local?sslmode=disable, use -count=1. Source-grep tests break on refactors. Prove each new test by removing its fix first. Clear Linking.openURL spy before asserting. zsh: ${=VAR} splits lists. jest.mock factories reference only mock* variables. Do not spread actual.api inside a jest.mock of @/lib/api. A new backend route must be added to tests/authz_routes_test.go.