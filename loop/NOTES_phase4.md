# Lume Loop Notes: Phase 4 (round 1446)
Goal: every row BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never run git (read .git/HEAD). Owner steps: OWNER_CHECKS_phase4.md.
Rules: English only (es, fr untouched). Never action ask. Never prettier --write. Never jest -u. One follow-up per flagged task, then park. Prompts end DONE, CHECKED, BLOCKED, NEXT. Up to 8 numbered steps per prompt (loop cap seen as 5: keep to 5). Every prompt says work only on loop/phase4.

## Checkpoint
Run at 1444: tsc 0, Jest, Go -race, ESLint 0 (1426 full run: Jest 582 suites, 5,014 tests; Go -race 50 ok). Next checkpoint due 1455.

## Row 31
Clean rounds in a row: 0 of 10. Reset at 1443 (bug found and fixed).
1436: freeze lastGymDate fix. 1437, 1438: addExerciseToTemplate not reproduced, closed.
1439: session weight pad shows saved unit. 1442: render test, clean.
1443: useCreateOnce keeps every tried name; rename after timeout no longer duplicates. Bug, not clean.
1441: not run (private helpers). Not counted.
1445: recipe rename render test, test only. Not counted.
Refactor, housekeeping, verification and checkpoint rounds do not count.
Row 31 log lines for 1436 and 1443: added in 1446.

## Status (from PHASE4_ROWS.md, the source of truth)
Rows: 38 BUILT, Row 23 PARTIAL, Row 31 PARTIAL, Row 33 DIFFERENT. None EXACT (Maestro not installed).
Owner checks pending: 20, 23, 26, 27, 32. Simulator flows only in row 23 and soak rows.

## Loop queue
1446: Row 31 log lines, status check, addExerciseToTemplate caller count (running).
Then: delete or keep api.gym.addExerciseToTemplate (after caller count); merge three parser property files; rename customFoodValues.ts; slim numberEntryBarProperties.render.test.tsx; round1 copied in three places; remove gymSession.padWeight and unitKg once es and fr may be edited; move seedOf and unitOf to a pure module only with permission.

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec 2026. Run one live scan, rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro. Set a +clerk_test E2E_EMAIL.
3. Apple, RevenueCat and hosted steps: OWNER_CHECKS_phase4.md.
4. Hosted migrations: run the check query in OWNER_CHECKS_phase4.md section 6 first.
5. Deploy backend (saved-food PUT, limits, bounds, field messages, template retry) before ship.
6. Pick an option for double tap log (see Blocked).
7. Es and fr text for labelScan.amountNotNumber, amountNegative, servingSizeNeeded, gymSession.padWeightUnit.
8. Approve or refuse a backend clamp for food search values.
9. Confirm refusal of negative or unreadable macros, and blank or zero serving size.
10. Allow move of seedOf, unitOf and saved unit logic into a pure module.
11. Rename rule: after timeout and rename, does retry rename the saved row or keep the first name?

## Blocked on Isa (do not retry)
gymSession.unitKg says kg. Comma in whole-number mode. Muscle volume unit label. Bodyweight reps in volume. Weight with no unit. Gym leave alert status read. Delete workout control at launch. Lb label gym value box. Idempotency-Key on saved food, gym template, recipe create. Quick add stay-open. New recipe destination. Hosted unit migrations. Server bound for recipe and saved-meal logs. es and fr for labelScan strings and padWeightUnit. Refusal of negative or unreadable figures. Blank macro as 0 g; parser reads '1,000' as 1. Double tap log on recipes and saved meals (1 queue with replay checks; 2 read the day's rows before retry; 3 Idempotency-Key on both log routes). addExerciseToTemplate unqueued POST (no app caller). Server clamp for Open Food Facts and USDA search. Gym set pads: refuse 0 reps? Non-ASCII digits typed into a pad dropped silently. Rename after timeout: keep first name or update it.

## Not fixed (spotted)
gymSession.padWeight unused (keep: es/fr parity). gymSession.unitKg not read by session.tsx. Weight caption shows raw codes kg and lb. customFoodValues.ts name misleading. Plan uses UTC when zone unreadable. Many files fail prettier --check. Recents on recipe screen only cover selected day. Lb celebration one decimal, kg whole kg. Shared expo-router mock lacks useNavigation. Mixed-unit muscle totals wrong until rebuilt. 82 suites print console output. planned_weight_unit on template_exercises. Saved-food delete worklets warning. createTemplate has no idempotency key. Saved-food serving_size has no server bound. Food search passes Open Food Facts and USDA values unclamped. Non-number value still shows 'too large'. Round1 copied in label scan, onboarding measurements, Food tab. Three overlapping parser property files. Overlap: session weight unit render test and sessionWeightUnit.render.test.tsx. loop/NOTES_phase4 had wrong row statuses (fixed 1446). 65 old .bak files in /tmp (not ours, leave alone).

## Parked
Gym leave alert Save during finish check. Detail sheet active flag. Row 23 simulator runs. Nested RN-screens dedupe. Scan pipeline hunt. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. 49 id::text queries. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa). es and fr text. null quiet hours. 0 kcal rule. formatGrams. 403 source. restore and useExportShare busy guard. Entry limit test names easy to confuse. addExerciseToTemplate wrapper and apiSurface case: delete or keep.

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female). Deletion: Clerk first, then rows; Clerk 404 = deleted. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Check queueSession() === session before toast or navigation after a write. Whole-number mode reads a comma as thousands separator. Tests importing React Native must be *.render.test.tsx. Tests go in src/__tests__. Jev advisory only. Unsent saves kept after expired session. Repeated report on one task: park and move on. kgPerLb in gym/schedule.go kept on purpose. Freezing fails offline. Saved-food create queued though backend ignores Idempotency-Key. Edited saved dish goes through PUT. No Idempotency-Key header without Isa's approval. 1409: recipe and saved-meal queueing reverted. 1412: double tap parked. 1424, 1425, 1433: label scan and custom food refuse negative and unreadable figures and blank or zero serving size (Isa to confirm). fast-check not installed; use src/__tests__/helpers/seededPick.ts. 1436: freeze records server's frozen day as lastGymDate. 1438: addExerciseToTemplate not reproduced, closed. 1439: session weight pad shows saved unit. 1441: property test blocked by private helpers. 1442: render test instead of production move. 1443: useCreateOnce keeps every tried name; saved row keeps first name until Isa answers. 1444: checkpoint run. 1445: recipe rename render test, test only, not counted. 1446: Row 31 log housekeeping, not counted.

Gotchas: Node 22 at ~/.nvm/versions/node/v22.23.5/bin. Jest --ci inside perl alarm, never -u, TZ Australia/Adelaide. Read branch from .git/HEAD; never run git. Do not run prettier --write. Go DB: postgres://localhost:5432/lume_test_local?sslmode=disable, use -count=1. Source-grep tests break on refactors. Prove each fix: remove it, see the test fail, restore, compare SHA-256. jest.mock factories reference only mock* variables. A new backend route must be added to tests/authz_routes_test.go. 65 .bak files in /tmp are not ours; leave alone.

LATEST REPORT (1445): recipe rename test added to src/__tests__/render/newRecipeRetryAfterTimeout.render.test.tsx. Proof: without the tried-names logic the new test failed (2 recipes, 1 expected); restored, SHA-256 matched. Recipe and template retry tests 6 of 6. tsc 0. ESLint 0 on changed test.

LOOP NOTE: prompts max 5 numbered steps. Keep it that way.