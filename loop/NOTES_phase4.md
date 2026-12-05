# Lume Loop Notes: Phase 4 (round 1443)
Goal: every row BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never run git (read .git/HEAD). Owner steps: OWNER_CHECKS_phase4.md.
Rules: English only (es, fr untouched). Never action ask. Never prettier --write. Never jest -u. One follow-up per flagged task, then park. Prompts end DONE, CHECKED, BLOCKED, NEXT. Up to 8 numbered steps per prompt. Every prompt says work only on loop/phase4.

## Checkpoint
Due 1445: tsc, Jest, Go -race, ESLint. Last full run: 1426 (tsc 0; Jest 582 suites, 5,014 tests; Go -race 50 ok; ESLint 0). 1435 ran tsc and Jest only (584 suites, 5,041 tests).

## Row 31
Clean rounds in a row: 1 of 10. Reset at 1439. 1442 counted clean (session weight unit render test, 4 of 4 cases).
1436: freeze lastGymDate fix. 1437, 1438: addExerciseToTemplate not reproduced, closed.
1439: session weight pad and boxes show the saved unit (en key padWeightUnit).
1441: not run. Property test needs private helpers in session.tsx moved. Not counted.
1442: render test for session weight unit. Clean.
1443: bug hunt on useCreateOnce rename between timeout and retry. Result pending.
Refactor, housekeeping, verification and checkpoint rounds do not count.

## Status
Rows: 38 BUILT, Row 23 PARTIAL, Row 31 PARTIAL, Row 33 DIFFERENT. None EXACT (Maestro not installed).
Owner checks pending: 20, 23, 26, 27, 32. Simulator flows only in row 23 and soak rows.

## Loop queue
Bug hunt rotation: screen code read, useCreateOnce rename (in progress 1443), property tests, regression review.
After checkpoint 1445 (refactors): delete or keep api.gym.addExerciseToTemplate; merge three parser property files; rename customFoodValues.ts; slim numberEntryBarProperties.render.test.tsx; fix row statuses (Row 23 and 33 are not BUILT); round1 copied in three places; remove gymSession.padWeight and unitKg once es and fr may be edited; move seedOf and unitOf to a pure module only with permission.

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec 2026. Run one live scan, rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro. Set a +clerk_test E2E_EMAIL.
3. Apple, RevenueCat and hosted steps: OWNER_CHECKS_phase4.md.
4. Hosted migrations: run the check query in OWNER_CHECKS_phase4.md section 6 first.
5. Deploy backend (saved-food PUT, limits, bounds, field messages, template retry) before ship.
6. Pick an option for the double tap log (see Blocked).
7. Es and fr text for labelScan.amountNotNumber, amountNegative, servingSizeNeeded, gymSession.padWeightUnit.
8. Approve or refuse a backend clamp for food search values.
9. Confirm label scan and custom food refuse negative and unreadable macros, and a blank or zero serving size.
10. Allow the move of seedOf, unitOf and the saved unit logic out of session.tsx into a pure module.

## Blocked on Isa (do not retry)
gymSession.unitKg says kg. Comma in whole-number mode. Muscle volume unit label. Bodyweight reps in volume. Weight with no unit. Gym leave alert status read. Delete workout control at launch. Lb label gym value box. Idempotency-Key on saved food, gym template, recipe create. Quick add stay-open. New recipe destination. Hosted unit migrations. Server bound for recipe and saved-meal logs. es and fr for labelScan strings and padWeightUnit. Refusal of negative or unreadable figures. Blank macro as 0 g; parser reads '1,000' as 1. Double tap log on recipes and saved meals (1 queue with replay checks; 2 read the day's rows before retry; 3 Idempotency-Key on both log routes). addExerciseToTemplate unqueued POST (no app caller, closed). Server clamp for Open Food Facts and USDA search. Gym set pads: should 0 reps be refused? Non-ASCII digits typed into a pad are dropped silently.

## Not fixed (spotted)
gymSession.padWeight unused (keep: es/fr parity). gymSession.unitKg not read by session.tsx. Weight caption shows raw codes kg and lb. customFoodValues.ts name misleading. Template retry after rename makes a second workout. Plan uses UTC when zone unreadable. Many files fail prettier --check. Recents on recipe screen only cover selected day. Lb celebration one decimal, kg whole kg. Shared expo-router mock lacks useNavigation. Mixed-unit muscle totals wrong until rebuilt. 82 suites print console output. planned_weight_unit on template_exercises. Saved-food delete worklets warning. createTemplate has no idempotency key. Saved-food serving_size has no server bound. Food search passes Open Food Facts and USDA values unclamped. A non-number value still shows 'too large'. Round1 copied in label scan, onboarding measurements, Food tab. Three overlapping parser property files. Overlap: session weight unit render test and sessionWeightUnit.render.test.tsx. Round 1436 has no Row 31 log line. 65 old .bak files in /tmp (not ours, leave alone).

## Parked
Gym leave alert Save during finish check. Detail sheet active flag. Row 23 simulator runs. Nested RN-screens dedupe. Scan pipeline hunt. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. 49 id::text queries. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa). es and fr text. null quiet hours. 0 kcal rule. formatGrams. 403 source. restore and useExportShare busy guard. Entry limit test names easy to confuse. addExerciseToTemplate wrapper and its apiSurface case: delete or keep (cleanup, after checkpoint).

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female). Deletion: Clerk first, then rows; Clerk 404 = deleted. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Check queueSession() === session before toast or navigation after a write. Whole-number mode reads a comma as thousands separator. Tests importing React Native must be *.render.test.tsx. Tests go in src/__tests__. Jev advisory only. Unsent saves kept after expired session. Repeated report on one task: park and move on. kgPerLb in gym/schedule.go kept on purpose. Freezing fails offline. Saved-food create queued though backend ignores Idempotency-Key. Edited saved dish goes through PUT. No Idempotency-Key header without Isa's approval. 1409: recipe and saved-meal queueing reverted. 1412: double tap parked. 1424, 1425, 1433: label scan and custom food refuse negative and unreadable figures and blank or zero serving size (Isa to confirm). fast-check not installed; use src/__tests__/helpers/seededPick.ts. 1436: freeze records the server's frozen day as lastGymDate. 1438: addExerciseToTemplate not reproduced, closed. 1439: session weight pad shows saved unit. 1441: property test blocked by private helpers; not run. 1442: render test instead of a production move. 1443: bug hunt on useCreateOnce chosen over Jev's refactor pick, because refactors are queued after the 1445 checkpoint and only bug hunt rounds count toward the exit rule.

Gotchas: Node 22 at ~/.nvm/versions/node/v22.23.5/bin. Jest --ci inside perl alarm, never -u, TZ Australia/Adelaide. Read branch from .git/HEAD; never run git. Do not run prettier --write. Go DB: postgres://localhost:5432/lume_test_local?sslmode=disable, use -count=1. Source-grep tests break on refactors. Prove each fix: remove it, see the test fail, restore, compare SHA-256. jest.mock factories reference only mock* variables. A new backend route must be added to tests/authz_routes_test.go. 65 .bak files in /tmp are not ours; leave alone.

LATEST REPORT (1442): clean. Gym session saves weight in the unit it shows, four cases checked.

CHECKPOINT DUE 1445.