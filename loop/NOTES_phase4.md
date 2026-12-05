# Lume Loop Notes: Phase 4 (round 1423)
Goal: every row BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never run git (read .git/HEAD). Owner steps: OWNER_CHECKS_phase4.md.
Rules: English only (es, fr untouched). Never action ask. Never prettier --write. Never jest -u. One follow-up per flagged task, then park. Prompts end DONE, CHECKED, BLOCKED, NEXT. Max 8 numbered steps per prompt.

## Checkpoint
Round 1423 is a checkpoint (tsc, full Jest, ESLint, no file changes). Last full gates 1415: tsc 0; Jest 576 suites, 4,949 tests, 10 snapshots; Go -race 50 ok; ESLint 0. Next full gates: 1430.

## Row 31 exit
Clean rounds in a row: 0 of 10. Reset at 1422 (custom food parser: typed negative saved as 0, unreadable fibre saved as 0 g; fixed in src/lib/food/customFoodValues.ts). Refactor, housekeeping and checkpoint rounds do not count.

## Status
All rows BUILT, none EXACT (Maestro not installed). Owner checks pending: 20, 23, 26, 27, 32. Row 31 PARTIAL. Simulator flows only in row 23 and soak rows.

## Loop queue
1423: checkpoint (this round).
1424: property round on label-scan amount parser in src/app/food/label-scan.tsx.
Then by rotation: diff review, read code, verify (Maestro unavailable), property, diff review, read code, verify.
Checkpoint 1430: full gates, rewrite this file, backfill rounds 1278 to 1403 in PHASE4_ROWS.md from git log.

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec 2026. Run one live scan, rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro. Set a +clerk_test E2E_EMAIL.
3. Apple, RevenueCat and hosted steps: OWNER_CHECKS_phase4.md.
4. Hosted migrations: run the check query in OWNER_CHECKS_phase4.md section 6 first.
5. Deploy backend (saved-food PUT, limits, bounds, field messages, template retry) before ship.
6. Pick one option for the double tap log (see Blocked on Isa).
7. Es and fr text for labelScan.amountNotNumber and labelScan.amountNegative.
8. Approve or refuse a backend clamp for food search values (see Not fixed).

## Blocked on Isa (do not retry)
gymSession.unitKg says kg. Comma in whole-number mode. Muscle volume unit label. Bodyweight reps in volume. Weight with no unit. Gym leave alert status read. Delete workout control at launch. Lb label gym value box. Idempotency-Key: saved food, gym template, recipe create. Quick add stay-open. New recipe destination. Hosted unit migrations. Server bound for recipe and saved-meal logs. es and fr for labelScan strings.
Double tap log on recipes and saved meals (RecipesList.tsx confirmLog, SavedMealsList.tsx logNow, api.ts recipes.log and savedMeals.log). Options: 1 queue with replay checks (about 20 failure assertions rewritten); 2 read the day's rows before a retry, no queue, 5xx not kept; 3 Idempotency-Key on both log routes. Parked after two attempts.
addExerciseToTemplate unqueued POST (tap again can add twice); needs Isa's double tap choice.

## Not fixed (spotted)
Template retry after rename makes a second workout. useCreateOnce misses a rename between timeout and retry. Plan uses UTC when zone unreadable. Many files fail prettier --check. Recents on recipe screen only cover selected day. Lb celebration one decimal, kg whole kg. Shared expo-router mock lacks useNavigation. Mixed-unit muscle totals wrong until rebuilt. 82 suites print console output. planned_weight_unit on template_exercises. Saved-food delete test worklets warning. createTemplate has no idempotency key. Saved-food serving_size has no server bound. After a freeze, local lastGymDate stays yesterday while server moves it to today. Entry limit test names easy to confuse. Food search passes Open Food Facts and USDA values unclamped (backend, needs approval). A non-number value still shows the 'too large' message. 65 old .bak files in /tmp (not ours, leave alone).

## Parked
Gym leave alert Save during finish check. Detail sheet active flag. Row 23 simulator runs. Nested RN-screens dedupe. Scan pipeline hunt. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. 49 id::text queries. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa). es and fr text. null quiet hours. 0 kcal rule. formatGrams. 403 source. restore and useExportShare busy guard. closeOrFallback router parameter always global (only unit test passes a fake).

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female). Deletion: Clerk first, then rows; Clerk 404 = deleted. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Check queueSession() === session before toast or navigation after a write. Whole-number mode reads a comma as thousands separator. Tests importing React Native must be *.render.test.tsx. Tests go in src/__tests__, never src/app. Jev advisory only. Unsent saves kept after expired session. Refactors, housekeeping, checkpoints and safety cleanups do not count toward Row 31. Repeated report on one task: park and move on. kgPerLb in gym/schedule.go kept on purpose. Freezing fails offline; takes no day. Saved-food create queued though backend ignores Idempotency-Key. Edited saved dish goes through PUT, queued on transient failure. Refused saved-food delete restores dish with error toast. LB factor gap harmless up to 1,500 lb. No Idempotency-Key header without Isa's approval; useCreateOnce is app only.
1409: round reverted; queueing recipe and saved-meal logs would rewrite about 20 tests.
1412: double tap fix parked after two reports with no code change.
1419: too large bug chosen (counts as a finding, resets clean count).
1420: property based round (counts, no bug).
1421: entry limit input read found quickAdd bug, fixed (counts, resets clean count).
1422: custom food parser property round found negative and unreadable fibre bug, fixed (resets clean count).
1423: checkpoint chosen over Jev's label scan pick (81%). Reason: the loop note for this round requires a checkpoint with no file changes, and the 1422 reset needs a green baseline before more hunting.

Gotchas: Node 22 at ~/.nvm/versions/node/v22.23.5/bin. Jest --ci inside perl alarm, never -u, TZ Australia/Adelaide. Read branch from .git/HEAD; never run git. Do not run prettier --write. Go DB: postgres://localhost:5432/lume_test_local?sslmode=disable, use -count=1. Source-grep tests break on refactors. Prove each new test by removing its fix first. jest.mock factories reference only mock* variables. Mocks of api.recipes or api.gym need list or getTemplates. A new backend route must be added to tests/authz_routes_test.go. 65 .bak files in /tmp are not ours; leave alone.