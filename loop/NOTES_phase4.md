# Lume Loop Notes: Phase 4 (round 1414)
Goal: every row BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never run git (read .git/HEAD). Owner steps: OWNER_CHECKS_phase4.md.
Rules: English only (es, fr untouched). Never action ask. Never prettier --write. Never jest -u. One follow-up per flagged task, then park. Prompts end DONE, CHECKED, BLOCKED, NEXT. Prompts have at most 5 numbered steps.

## Checkpoint
Last full gates 1409: tsc 0; Jest 575 suites, 4,943 tests, 10 snapshots; Go -race 50 ok; ESLint 0. Next full gates: 1415.

## Row 31 exit
Clean rounds in a row: 0 of 10. Reset at 1410 (log POST retry finds). Refactor rounds do not count.

## Status
All rows BUILT, none EXACT (Maestro not installed). Owner checks pending: 20, 23, 26, 27, 32. Row 31 PARTIAL. Simulator flows only in row 23 and soak rows.

## Loop queue
Done: sendSavedDelete and sendDelete merged (round 1395; one sendDelete in src/lib/data/mutations.ts, 404 = deleted).
Now (1414): goBackOrHome copies into one shared helper. Refactor, not counted.
Then: log-session and muscles copies; five freeze duplicates; freezeDate vs frozenDates.
Housekeeping (not counted): PHASE4_ROWS.md log 1278 to 1414 and this file at a checkpoint.

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec 2026. Run one live scan, rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro. Set a +clerk_test E2E_EMAIL.
3. Apple, RevenueCat and hosted steps: OWNER_CHECKS_phase4.md.
4. Hosted migrations: run the check query in OWNER_CHECKS_phase4.md section 6 first.
5. Deploy backend (saved-food PUT, limits, bounds, field messages, template retry) before ship.
6. Pick one option for the double tap log (see Blocked on Isa).
7 to 18: see Blocked on Isa and OWNER_CHECKS_phase4.md.

## Blocked on Isa (do not retry)
gymSession.unitKg says kg. Comma in whole-number mode. Muscle volume unit label. Bodyweight reps in volume. Weight with no unit. Gym leave alert status read. Delete workout control and at launch. Lb label gym value box. Idempotency-Key: saved food, gym template, recipe create. Quick add stay-open. New recipe destination. Hosted unit migrations. Server bound for recipe and saved-meal logs. es and fr for labelScan.amountNegative.
Double tap log on recipes and saved meals (RecipesList.tsx confirmLog, SavedMealsList.tsx logNow, api.ts recipes.log and savedMeals.log). Options: 1 queue with replay checks (rewrite about 20 failure assertions as an approved change); 2 read the day's rows before a retry, no queue, 5xx not kept; 3 Idempotency-Key on both log routes on the server (the exact fix). Parked after two attempts.

## Not fixed (spotted)
Template retry after rename makes a second workout. Value not a number shows 'too large'. Plan uses UTC when zone unreadable. Many files fail prettier --check. Recents on recipe screen only cover selected day. Lb celebration one decimal, kg whole kg. Shared expo-router mock lacks useNavigation. Mixed-unit muscle totals wrong until rebuilt. 82 suites print console output. planned_weight_unit on template_exercises. Saved-food delete test worklets warning. createTemplate has no idempotency key. Saved-food serving_size has no server bound. addExerciseToTemplate unqueued POST (needs Isa's double tap choice first). 65 old .bak files in /tmp (not ours, leave alone).

## Parked
Gym leave alert Save during finish check. Detail sheet active flag. Row 23 simulator runs. Nested RN-screens dedupe. Scan pipeline hunt. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. 49 id::text queries. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa). es and fr text. null quiet hours. 0 kcal rule. formatGrams. 403 source. restore and useExportShare busy guard.

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female). Deletion: Clerk first, then rows; Clerk 404 = deleted. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Check queueSession() === session before toast or navigation after a write. Whole-number mode reads a comma as thousands separator. Tests importing React Native must be *.render.test.tsx. Tests go in src/__tests__, never src/app. Jev advisory only. Unsent saves kept after expired session. Refactors and safety cleanups do not count toward Row 31. Repeated report on one task: park and move on. kgPerLb in gym/schedule.go kept on purpose. Freezing fails offline; takes no day. Saved-food create queued though backend ignores Idempotency-Key. Edited saved dish goes through PUT, queued on transient failure. Refused saved-food delete restores dish with error toast. LB factor gap harmless up to 1,500 lb. Server bound parked for Isa.
1412: Double tap fix parked after two reports with no code change.
1412: The automatic flag on that report was stale: tsc 0 and 128 of 128 affected tests passed after its revert.
1413: Loop rejected a 7 step prompt. Rewritten with 5 steps.
1414: sendDelete merge confirmed done in round 1395, removed from queue. Picked goBackOrHome refactor next.

Gotchas: Node 22 at ~/.nvm/versions/node/v22.23.5/bin. Jest --ci inside perl alarm, never -u, TZ Australia/Adelaide. Read branch from .git/HEAD; never run git. Do not run prettier --write. Go DB: postgres://localhost:5432/lume_test_local?sslmode=disable, use -count=1. Source-grep tests break on refactors. Prove each new test by removing its fix first. zsh: ${=VAR} splits lists. jest.mock factories reference only mock* variables. Do not spread actual.api inside a jest.mock of @/lib/api. A new backend route must be added to tests/authz_routes_test.go.

LATEST REPORT (1413): sendDelete merge already done in 1395; no code change. Double tap decision still open with Isa.