# Lume Loop Notes: Phase 4 (round 1484)
Goal: every row BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never run git (read .git/HEAD). Owner steps: OWNER_CHECKS_phase4.md.
Rules: English only (es, fr untouched). Never action ask. Never prettier --write. Never jest -u. One follow-up per flagged task, then park. Simulator only in row 23 and soak rows. Max 5 numbered steps per prompt (loop limit; brief's 8 is overridden). Every prompt states the branch rule first and ends with DONE, CHECKED, BLOCKED, NEXT.

## Status
33 rows: 31 BUILT (owner check pending: 20, 23, 26, 27, 32; row 33 partial). 23 PARTIAL (Maestro not installed). 31 PARTIAL (soak). None EXACT.

## Row 31 soak
Clean streak: 0 of 10. Round 1482 found a label scan capture double tap, which reset the streak.
Earlier resets: 1463, 1464, 1467, 1474, 1482.
1482: failing test labelScan.captureDoublePress.render.test.tsx (two taps take two photos and two AI scans).
1483: prompt rejected by loop (8 steps), never ran.
1484 (now): the same follow-up fix, in-flight ref in capture(), 5 steps.
Queue: parser property test; number entry property test. Random Maestro after Maestro is installed.
Spotted: presetsFor rounds the as-logged chip (design choice). presetsFor gives Infinity above about 9e307 g (unreachable). A Number.isFinite filter would close it.

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec 2026. Run one live scan, rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro. Set a +clerk_test E2E_EMAIL.
3. Apple, RevenueCat and hosted steps: OWNER_CHECKS_phase4.md. Check hosted migrations first.
4. Decide: double tap log on recipes and saved meals; server clamp for food search; refuse negative or unreadable macros and blank or zero serving (confirm); refuse 0 reps; rename after timeout; unknown units oz and slice; uncapped decimal overflow; dev warning bar; as-logged chip rounding.
5. es and fr text for labelScan strings and gymSession.padWeightUnit.
6. Allow moving seedOf, unitOf and saved unit logic into a pure module.
7. Write the 43 optional platform packages into package-lock.json?
8. Row 33: ranked ChatGPT fixes come back as rows.

## Blocked on Isa (do not retry)
Unit label and gym value items, Idempotency-Key on saved food, gym template and recipe create, hosted unit migrations, server bound for recipe and saved-meal logs, blank macro as 0 g, '1,000' parsing, addExerciseToTemplate unqueued POST, non-ASCII digits, minus sign in entries, rename after timeout, 0 reps, uncapped decimal overflow, unknown units save as grams, 0 g food save, as-logged chip rounding. Owner items: Clerk peers, SDK 57, 43 optional packages, npm audit, Clerk pin, nested react-native-screens box.

## Parked
Row 33 groups 3 to 13. Parser property file merge. Rename customFoodValues.ts. Slim numberEntryBarProperties.render.test.tsx. round1 helper (copied in three places). Remove gymSession.padWeight and unitKg once es and fr are editable. Gym leave alert Save during finish check. Detail sheet active flag. Row 23 simulator runs. Scan pipeline hunt. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. 49 id::text queries. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation. Null quiet hours. 0 kcal rule. formatGrams. 403 source. restore and useExportShare busy guard. Shared expo-router mock lacks useNavigation. Session ended toast on dev launch (401). Sign in progress dots show 7 of 11. Weight caption shows raw codes. Plan uses UTC when zone unreadable. Many files fail prettier --check. Recents on recipe screen cover only the selected day. Mixed-unit muscle totals wrong until rebuilt. 82 suites print console output. Saved-food delete worklet warning. createTemplate and saved-food serving_size lack bounds and idempotency. addExerciseToTemplate can add twice after failure. Routes / and /(tabs) both point at home. Goal and Activity move on tap, no Continue. Shared Button has no double-press guard. Heaviest set with no reps saves first set's reps. NumberEntryBar maxLength default 6, others 5. Decimal entries of 400+ digits read as unset. Lone '.' shows in gym and plan boxes. Planned values pad: typing 0 shows 0 in pad, box shows 1. verify chains gates with &&. Label scan saves ml as quantityG. FoodItem has no unit (ml shows as g). PlannedValuesForm initial prop is test-only. Screen pack launch.png missing from INDEX.txt. Label scan fibre quietly dropped when unreadable, unlike other macros (confirm). Custom food save has no queueSession check (needed only if saving waits for server; the label scan screen does check it, so the earlier note was wrong).

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female). Deletion: Clerk first, then rows; Clerk 404 = deleted. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Check queueSession() === session before toast or navigation after a write. Whole-number mode reads a comma as thousands separator. Tests importing React Native must be *.render.test.tsx. Tests go in src/__tests__. Jev advisory only. Unsent saves kept after expired session. Repeated report on one task: park and move on. kgPerLb in gym/schedule.go kept on purpose. No Idempotency-Key header without Isa's approval. fast-check not installed; use seededPick.ts. Label scan and custom food refuse negative and unreadable figures and blank or zero serving (Isa to confirm). Dev warning bar kept in dev mode. Gym set unit stored with the row. Plan form starts on the user's weight unit. Uncapped decimal entries pinned as unset. Round 1482: label-scan read chosen; new bug gets a failing test first. Round 1484: fix of that bug (the one allowed follow-up).

Gotchas: Node 22 at ~/.nvm/versions/node/v22.23.5/bin. Jest --ci inside perl alarm, never -u, TZ Australia/Adelaide, run via bash -c. Read branch from .git/HEAD; never run git. Go DB: postgres://localhost:5432/lume_test_local?sslmode=disable, use -count=1. Source-grep tests break on refactors. Prove each fix. jest.mock factories reference only mock* variables. New backend route must be added to tests/authz_routes_test.go. Screenshots never committed. Simulator UDID AA9F02B4-2BA9-4651-973D-8733ABA5A6AC. Never pgrep -fl on node. reactCompiler is on: mocked hooks in render tests must be stores (useSyncExternalStore).