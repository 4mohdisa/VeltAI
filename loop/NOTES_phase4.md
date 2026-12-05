# Lume Loop Notes: Phase 4 (round 1436)
Goal: every row BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never run git (read .git/HEAD). Owner steps: OWNER_CHECKS_phase4.md.
Rules: English only (es, fr untouched). Never action ask. Never prettier --write. Never jest -u. One follow-up per flagged task, then park. Prompts end DONE, CHECKED, BLOCKED, NEXT. Max 5 numbered steps per prompt (loop rejects more). Every prompt says work only on loop/phase4.

## Checkpoint
1426 green: tsc 0; Jest 582 suites, 5,014 tests, 10 snapshots; ESLint 0; Go -race 50 ok.
1435 checkpoint: prompt rejected for 6 steps. Re-run as a 5 step round (tsc and full Jest only, no file changes). Result pending in 1436 report.
Next full checkpoint: 1445 (tsc, Jest, Go -race, ESLint).

## Row 31
Clean rounds in a row: 1 of 10 (1434 clean). Reset at 1433. Refactor, housekeeping, verification and checkpoint rounds do not count.

## Status
Rows: 38 BUILT, Row 23 PARTIAL, Row 31 PARTIAL, Row 33 DIFFERENT. None EXACT (Maestro not installed). Owner checks pending: 20, 23, 26, 27, 32. Simulator flows only in row 23 and soak rows.

## Loop queue
1436 on: bug hunt, rotating methods (screen code read, property tests, regression review).
Refactors after checkpoint: merge the three parser property files, rename customFoodValues.ts, slim numberEntryBarProperties.render.test.tsx (overlaps the pure test in src/__tests__/gymSetEntry.property.test.ts), check the weight pad unit label shows lb (session.tsx always passes gymSession.unitKg).

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec 2026. Run one live scan, rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro. Set a +clerk_test E2E_EMAIL.
3. Apple, RevenueCat and hosted steps: OWNER_CHECKS_phase4.md.
4. Hosted migrations: run the check query in OWNER_CHECKS_phase4.md section 6 first.
5. Deploy backend (saved-food PUT, limits, bounds, field messages, template retry) before ship.
6. Pick one option for the double tap log (see Blocked on Isa).
7. Es and fr text for labelScan.amountNotNumber, amountNegative and servingSizeNeeded.
8. Approve or refuse a backend clamp for food search values.
9. Confirm label scan and custom food refuse negative and unreadable macros, and a blank or zero serving size.

## Blocked on Isa (do not retry)
gymSession.unitKg says kg. Comma in whole-number mode. Muscle volume unit label. Bodyweight reps in volume. Weight with no unit. Gym leave alert status read. Delete workout control at launch. Lb label gym value box. Idempotency-Key: saved food, gym template, recipe create. Quick add stay-open. New recipe destination. Hosted unit migrations. Server bound for recipe and saved-meal logs. es and fr for labelScan strings. Refusal of negative or unreadable figures (confirm). Blank macro value accepted as 0 g; parser reads '1,000' as 1. Double tap log on recipes and saved meals (options: 1 queue with replay checks; 2 read the day's rows before retry; 3 Idempotency-Key on both log routes). Parked after two attempts. addExerciseToTemplate unqueued POST (needs the double tap choice). Server clamp for Open Food Facts and USDA search values. Gym set pads: should 0 reps be refused (0.4 saves 0)? Non-ASCII digits typed into a pad are dropped silently (saves unset).

## Not fixed (spotted)
CustomFoodValues.ts name is misleading. Template retry after rename makes a second workout. useCreateOnce misses a rename between timeout and retry. addExerciseToTemplate can add twice after a failure. Plan uses UTC when zone unreadable. Many files fail prettier --check. Recents on recipe screen only cover selected day. Lb celebration one decimal, kg whole kg. Shared expo-router mock lacks useNavigation. Mixed-unit muscle totals wrong until rebuilt. 82 suites print console output. planned_weight_unit on template_exercises. Saved-food delete worklets warning. createTemplate has no idempotency key. Saved-food serving_size has no server bound. After a freeze, local lastGymDate stays yesterday. Food search passes Open Food Facts and USDA values unclamped (backend, needs approval). A non-number value still shows the 'too large' message. Three parser property files overlap. round1 copied in label scan, onboarding measurements and Food tab. 65 old .bak files in /tmp (not ours, leave alone). Row 23 and Row 33 status: confirm when the table is next reviewed.

## Parked
Gym leave alert Save during finish check. Detail sheet active flag. Row 23 simulator runs. Nested RN-screens dedupe. Scan pipeline hunt. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. 49 id::text queries. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa). es and fr text. null quiet hours. 0 kcal rule. formatGrams. 403 source. restore and useExportShare busy guard. Entry limit test names easy to confuse.

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female). Deletion: Clerk first, then rows; Clerk 404 = deleted. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Check queueSession() === session before toast or navigation after a write. Whole-number mode reads a comma as thousands separator. Tests importing React Native must be *.render.test.tsx. Tests go in src/__tests__. Jev advisory only. Unsent saves kept after expired session. Repeated report on one task: park and move on. kgPerLb in gym/schedule.go kept on purpose. Freezing fails offline. Saved-food create queued though backend ignores Idempotency-Key. Edited saved dish goes through PUT. No Idempotency-Key header without Isa's approval. 1409: recipe and saved-meal queueing reverted. 1412: double tap parked. 1424, 1425, 1433: label scan and custom food refuse negative and unreadable figures, and label scan refuses blank or zero serving size (Isa to confirm). fast-check not installed; use src/__tests__/helpers/seededPick.ts. Refactor, verification and checkpoint rounds do not count toward Row 31. 1434: gym set entry property round; pure parser moved to src/lib/numberEntry.ts unchanged. 1435: Jev said ask 42%; not used, checkpoint needs no answer.

Gotchas: Node 22 at ~/.nvm/versions/node/v22.23.5/bin. Jest --ci inside perl alarm, never -u, TZ Australia/Adelaide. Read branch from .git/HEAD; never run git. Do not run prettier --write. Go DB: postgres://localhost:5432/lume_test_local?sslmode=disable, use -count=1. Source-grep tests break on refactors. Prove each fix: remove it, see the test fail, restore, compare SHA-256. jest.mock factories reference only mock* variables. A new backend route must be added to tests/authz_routes_test.go. Tests importing React Native must be *.render.test.tsx. 65 .bak files in /tmp are not ours; leave alone.