# Lume Loop Notes: Phase 4 (round 1467)
Goal: every row BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never run git (read .git/HEAD). Owner steps: OWNER_CHECKS_phase4.md.
Rules: English only (es, fr untouched). Never action ask. Never prettier --write. Never jest -u. One follow-up per flagged task, then park. Prompts end DONE, CHECKED, BLOCKED, NEXT. Simulator only in row 23 and soak rows.

## Status
33 rows. 32 BUILT (owner check pending). 33 BUILT (partial). Row 23 PARTIAL (simulator flow, Maestro not installed). Row 31 PARTIAL (soak). None EXACT.
Owner checks pending: 20, 23, 26, 27, 32.

## Row 32
Launch crash fixed 1453. Require cycle hooks/mutations fixed 1459. Relaunch 1461: no require cycle warning. Dev warning bar stays (Clerk and RevenueCat dev keys absent; decision in OWNER_CHECKS). Open, all Isa: expo-doctor 3, 4, 6 to 10, 43 optional packages, npm vulnerabilities, Clerk pin. Nested react-native-screens fixed in code (1462), Isa to tick.

## Row 33
6 of 63 screens plus launch.png. PDF /tmp/lume_screen_pack/Lume_screen_pack.pdf. Plan SCREEN_PACK_PLAN.md. Index INDEX.txt (launch.png missing). Parked: groups 3 to 13, rest of group 2. Pillow not installed. Time box ended.

## Row 31 soak
Clean rounds: 0 of 10. Resets: 1463 (gym session late history unit bug, fixed), 1464 (PlannedValuesForm default unit ignored lb setting, fixed). Latest report repeats 1464 and is not counted. Refactor, housekeeping, verification and checkpoint rounds do not count.
Queue: bug hunt methods in turn: screen code read (done 1463, 1464); random Maestro (after install, skipped while not installed); property tests on parsers (1467 running, numberEntry); diff review; verify.

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec 2026. Run one live scan, rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro. Set a +clerk_test E2E_EMAIL.
3. Apple, RevenueCat and hosted steps: OWNER_CHECKS_phase4.md.
4. Hosted migrations: run the check query in OWNER_CHECKS_phase4.md section 6 first.
5. Deploy backend before ship.
6. Pick an option for double tap log on recipes and saved meals.
7. Es and fr text for labelScan strings and gymSession.padWeightUnit.
8. Approve or refuse a backend clamp for food search values.
9. Confirm refusal of negative or unreadable macros, and blank or zero serving size.
10. Allow move of seedOf, unitOf and saved unit logic into a pure module.
11. Rename rule after timeout: keep first name or update it?
12. Refuse 0 reps on gym set pads?
13. Write the 43 optional platform packages into package-lock.json?
14. Row 33: keep the earlier notes history? Ranked ChatGPT fixes come back as rows.
15. Dev warning bar: add Clerk and RevenueCat dev keys, or hide the two warnings in local dev?

## Blocked on Isa (do not retry)
gymSession.unitKg says kg. Comma in whole-number mode. Muscle volume unit label. Bodyweight reps in volume. Weight with no unit. Gym leave alert status read. Delete workout control at launch. Lb label gym value box. Idempotency-Key on saved food, gym template, recipe create. Quick add stay-open. New recipe destination. Hosted unit migrations. Server bound for recipe and saved-meal logs. Es and fr for labelScan and padWeightUnit. Refusal of negative or unreadable figures. Blank macro as 0 g; parser reads '1,000' as 1. Double tap log. addExerciseToTemplate unqueued POST. Server clamp for Open Food Facts and USDA search. Non-ASCII digits dropped silently. Rename after timeout. Refuse 0 reps.

## Not fixed (spotted)
Your session ended toast on launch in local dev auth (401). Sign in progress dots show 7 of 11 from saved answers. gymSession.padWeight unused (keep for es and fr parity). gymSession.unitKg not read by session.tsx. Weight caption shows raw codes kg and lb. customFoodValues.ts name misleading. Plan uses UTC when zone unreadable. Many files fail prettier --check. Recents on recipe screen only cover selected day. Mixed-unit muscle totals wrong until rebuilt. 82 suites print console output. Saved-food delete worklets warning. createTemplate has no idempotency key. Saved-food serving_size has no server bound. Food search passes Open Food Facts and USDA values unclamped. Non-number value shows too large. round1 copied in label scan, onboarding measurements, Food tab. Three overlapping parser property files. addExerciseToTemplate can add twice after failure. Routes / and /(tabs) both point at home. Onboarding options pre-selected in captures. Goal and Activity move on on tap, no Continue button. mappers.ts timestamp changed after rewrite. Shared Button has no double press guard. Heaviest set with no reps saves first set's reps (fix candidate). PlannedValuesForm initial prop only used by tests (drop or give a caller).

## Parked
Row 33 groups 3 to 13 and rest of group 2. Parser property file merge. Rename customFoodValues.ts. Slim numberEntryBarProperties.render.test.tsx. round1 helper. Remove gymSession.padWeight and unitKg once es and fr may be edited. Move seedOf and unitOf to a pure module (needs permission). Gym leave alert Save during finish check. Detail sheet active flag. Row 23 simulator runs. Scan pipeline hunt. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. 49 id::text queries. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa). Null quiet hours. 0 kcal rule. formatGrams. 403 source. restore and useExportShare busy guard. Entry limit test names confusable. Freeze fails offline (by design). Shared expo-router mock lacks useNavigation.

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female). Deletion: Clerk first, then rows; Clerk 404 = deleted. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Check queueSession() === session before toast or navigation after a write. Whole-number mode reads a comma as thousands separator. Tests importing React Native must be *.render.test.tsx. Tests go in src/__tests__. Jev advisory only. Unsent saves kept after expired session. Repeated report on one task: park and move on. kgPerLb in gym/schedule.go kept on purpose. No Idempotency-Key header without Isa's approval. fast-check not installed; use src/__tests__/helpers/seededPick.ts. Label scan and custom food refuse negative and unreadable figures and blank or zero serving size (Isa to confirm). Dev warning bar kept as expected in dev mode (1462). Gym set unit stored with the row when filled in (1463). Plan form starts on the user's weight unit (1464). Round 1467 runs the parser property test; open Isa questions are pinned in comments, not changed.

Gotchas: Node 22 at ~/.nvm/versions/node/v22.23.5/bin. Jest --ci inside perl alarm, never -u, TZ Australia/Adelaide. Read branch from .git/HEAD; never run git. Go DB: postgres://localhost:5432/lume_test_local?sslmode=disable, use -count=1. Source-grep tests break on refactors. Prove each fix. jest.mock factories reference only mock* variables. New backend route must be added to tests/authz_routes_test.go. Screenshots never committed. zsh does not word-split $VARS; use bash -c. Simulator UDID AA9F02B4-2BA9-4651-973D-8733ABA5A6AC. Never pgrep -fl on node.