# Lume Loop Notes: Phase 4 (round 1426)
Goal: every row BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never run git (read .git/HEAD). Owner steps: OWNER_CHECKS_phase4.md.
Rules: English only (es, fr untouched). Never action ask. Never prettier --write. Never jest -u. One follow-up per flagged task, then park. Prompts end DONE, CHECKED, BLOCKED, NEXT. Max 8 numbered steps per prompt, up to 3 screens of one kind.

## Checkpoint
1423 green: tsc 0; Jest 581 suites, 4,982 tests, 10 snapshots; ESLint 0. Go -race 50 ok.
1426: full gates now (after the custom food parser change in 1425). Next scheduled checkpoint: 1435.

## Row 31 exit
Clean rounds in a row: 0 of 10. Reset at 1425 (custom food saved unreadable protein, carbs or fat as 0 g). Earlier resets: 1424, 1422, 1419, 1421. Refactor, housekeeping and checkpoint rounds do not count.

## Status
All rows BUILT, none EXACT (Maestro not installed). Owner checks pending: 20, 23, 26, 27, 32. Row 31 PARTIAL. Simulator flows only in row 23 and soak rows.

## Loop queue
1426: checkpoint, full gates, write loop/CHECKPOINT_phase4.md (running).
1427: read code (recipe and saved-meal log paths), no change.
1428: verify (Maestro unavailable).
1429: property round.
1430: diff review of custom food and label scan changes since 1423.
1431: housekeeping: rewrite this file, backfill rounds 1278 to 1403 in PHASE4_ROWS.md from git log.

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec 2026. Run one live scan, rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro. Set a +clerk_test E2E_EMAIL.
3. Apple, RevenueCat and hosted steps: OWNER_CHECKS_phase4.md.
4. Hosted migrations: run the check query in OWNER_CHECKS_phase4.md section 6 first.
5. Deploy backend (saved-food PUT, limits, bounds, field messages, template retry) before ship.
6. Pick one option for the double tap log (see Blocked on Isa).
7. Es and fr text for labelScan.amountNotNumber and labelScan.amountNegative.
8. Approve or refuse a backend clamp for food search values.
9. Confirm label scan and custom food now refuse negative and unreadable macros (was saved as 0; an old test pinned that).

## Blocked on Isa (do not retry)
gymSession.unitKg says kg. Comma in whole-number mode. Muscle volume unit label. Bodyweight reps in volume. Weight with no unit. Gym leave alert status read. Delete workout control at launch. Lb label gym value box. Idempotency-Key: saved food, gym template, recipe create. Quick add stay-open. New recipe destination. Hosted unit migrations. Server bound for recipe and saved-meal logs. es and fr for labelScan strings. Refusal of negative or unreadable figures in label scan and custom food (confirm).
Double tap log on recipes and saved meals (RecipesList.tsx confirmLog, SavedMealsList.tsx logNow, api.ts recipes.log and savedMeals.log). Options: 1 queue with replay checks; 2 read the day's rows before a retry, no queue; 3 Idempotency-Key on both log routes. Parked after two attempts.
addExerciseToTemplate unqueued POST (needs the double tap choice).

## Not fixed (spotted)
Label scan serving size becomes 100 g when unreadable or blank. customFoodValues.ts name is misleading (now the shared parser for two screens). Template retry after rename makes a second workout. useCreateOnce misses a rename between timeout and retry. Plan uses UTC when zone unreadable. Many files fail prettier --check. Recents on recipe screen only cover selected day. Lb celebration one decimal, kg whole kg. Shared expo-router mock lacks useNavigation. Mixed-unit muscle totals wrong until rebuilt. 82 suites print console output. planned_weight_unit on template_exercises. Saved-food delete test worklets warning. createTemplate has no idempotency key. Saved-food serving_size has no server bound. After a freeze, local lastGymDate stays yesterday while server moves it to today. Entry limit test names easy to confuse. Food search passes Open Food Facts and USDA values unclamped (backend, needs approval). A non-number value still shows the 'too large' message. 65 old .bak files in /tmp (not ours, leave alone).

## Parked
Gym leave alert Save during finish check. Detail sheet active flag. Row 23 simulator runs. Nested RN-screens dedupe. Scan pipeline hunt. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. 49 id::text queries. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa). es and fr text. null quiet hours. 0 kcal rule. formatGrams. 403 source. restore and useExportShare busy guard. closeOrFallback router parameter always global. Rename customFoodValues.ts.

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female). Deletion: Clerk first, then rows; Clerk 404 = deleted. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Check queueSession() === session before toast or navigation after a write. Whole-number mode reads a comma as thousands separator. Tests importing React Native must be *.render.test.tsx. Tests go in src/__tests__, never src/app. Jev advisory only. Unsent saves kept after expired session. Refactors, housekeeping, checkpoints and safety cleanups do not count toward Row 31. Repeated report on one task: park and move on. kgPerLb in gym/schedule.go kept on purpose. Freezing fails offline; takes no day. Saved-food create queued though backend ignores Idempotency-Key. Edited saved dish goes through PUT, queued on transient failure. LB factor gap harmless up to 1,500 lb. No Idempotency-Key header without Isa's approval; useCreateOnce is app only.
1409: round reverted; queueing recipe and saved-meal logs would rewrite about 20 tests.
1412: double tap fix parked after two reports with no code change.
1419, 1421, 1422, 1424, 1425: bugs found and fixed (reset clean count).
1423: checkpoint, green.
1424: label scan refuses negative and unreadable figures. Reverses a pinned test; Isa to confirm.
1425: custom food reads protein, carbs and fat with typedFigure (unreadable is refused, not 0 g). Fibre unchanged. 21 cases added to customFoodParse.property.test.ts. Isa to confirm.
1426: checkpoint chosen over a read round; the shared parser changed twice in a row. Checkpoint rounds do not count.

Gotchas: Node 22 at ~/.nvm/versions/node/v22.23.5/bin. Jest --ci inside perl alarm, never -u, TZ Australia/Adelaide. Read branch from .git/HEAD; never run git. Do not run prettier --write. Go DB: postgres://localhost:5432/lume_test_local?sslmode=disable, use -count=1. Source-grep tests break on refactors. Prove each new test by removing its fix first. jest.mock factories reference only mock* variables. Mocks of api.recipes or api.gym need list or getTemplates. A new backend route must be added to tests/authz_routes_test.go. 65 .bak files in /tmp are not ours; leave alone.