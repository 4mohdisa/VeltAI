# Lume Loop Notes: Phase 4 (round 1574)
Goal: every row BUILT or EXACT, soak exit met. Branch loop/phase4 only; never run git. Owner steps: OWNER_CHECKS_phase4.md.
Rules: English only (es, fr untouched). Never ask, prettier --write or jest -u. One follow-up per flagged task, then park. Simulator only in rows 23 and soak. Prompt step cap 8. Prompts end with DONE, CHECKED, BLOCKED, NEXT. Prompts must name loop/phase4 and forbid git commands.

## Status
41 rows: 39 BUILT (owner check pending: 20, 23, 26, 27, 32; 33 partial), 2 PARTIAL (23 no Maestro, 31 soak). None EXACT, none DIFFERENT.

## Row 31 soak
Clean streak: 0 of 10 (1573 fixed camera close bug in label-scan and photo-capture).
Last checkpoint: 1571 green (tsc 0, Jest 619 suites, 5203 tests, 10 snapshots, Go race 49 ok, verify exit 0).
Row 31 notes in PHASE4_ROWS.md: 1553, 1558, 1565, 1566, 1568, 1570, 1573 (1573 added in 1574).
Exit: gates green, Row 23 BUILT (owner check pending) once flows written, 10 clean rounds in a row.

## Method rotation
1574: checkpoint (full gates, in progress). 1575: bug hunt on seeded user flows (no simulator). 1576: property based tests on logic. 1577: read screen code for bugs. 1578: review Phase 4 diff for regressions. 1579: checkpoint. Then repeat.

## In progress
Round 1574: checkpoint after the 1573 scan screen fix.

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec. Run live scan; rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro; set E2E_EMAIL. Row 23 flows written; run blocked.
3. Owner steps in OWNER_CHECKS; hosted migrations first.
4. Decide: Meals today (nutrition.tsx:73) lists Food tab day; ring uses today.
5. Decide batch: double tap log; food search server clamp; negative or unreadable macros; blank or zero serving; 0 reps; rename after timeout; oz and slice units; uncapped decimal overflow; dev warning bar; as-logged chip rounding; '1,000' parsing; decimal comma in whole-number pad; server food name length.
6. Allow moving seedOf and unitOf into a pure module?
7. Row 33: ranked ChatGPT fixes come back as rows.
8. Exercise-progress labels all weights kg; needs progress unit and lb key.
9. Win back: Back goes to Home; point it at Subscription too?
10. Saved foods Add: double tap guard?
11. Saved food refused with a 4xx other than 401 stays local with no message. Show an error?
12. Server PUT /api/goals (goals.go:405) uses 1200 floor when sex unknown; app uses 1500. Align?

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, blank macro as 0 g, non-ASCII digits, minus sign, unknown units, 0 g save, whole-gram chips. Owner: Clerk, SDK 57, npm audit, nested screens.

## Parked
todayISO dedupe (import cycle). Row 33 groups 3 to 13. MorningBriefCard hard-coded English (do not translate). Test tidy: merge parser property files, slim numberEntryBarProperties, round1 copied thrice, rename customFoodValues.ts, expo-router mock lacks useNavigation, goalProperties own generator (use shared pickFrom). Console noise. Food logs GET timeout in full runs. Gym leave alert Save; sign in dots; weight caption codes; lone '.' in boxes; Button double-press guard; ring skeleton follows Food tab day; Gym labels follow app language only after reload. Data: label scan ml as quantityG; mixed-unit muscle totals; heaviest set reps; createTemplate bounds; plan UTC fallback; 400+ digit decimals; best set window; withCalorieFloor passes a decimal above floor unchanged (corrupt record only, not reachable). TodayCard focus revalidate test.

## Decisions
Calorie floor 1500 (1200 female), one helper withCalorieFloor. Stored calorie target is raised, never lowered, on sex change (onboarding.submit.test.ts). Deletion: Clerk first; 404 = deleted. Delete guard is a module zustand store keyed by queue session. AI consent per account. Only purchases.ts imports RevenueCat. No values in analytics; analytics and notifications off by default. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Saved foods kept on 401. Check queueSession() before toast or navigation after a waiting write. Whole-number mode: comma is thousands. RN tests *.render.test.tsx in src/__tests__. Unsent saves kept after expiry. No Idempotency-Key without Isa. seededPick, not fast-check. Pin design choices in tests. '1,000' reads 1. Uncapped decimals pinned unset. Stop needs Row 23 and 31 done. New bug gets failing test first. Double push fixed with usePushOnce. Background reads fail silently; load or refetch shows error. Win back Back keeps home fallback (Isa may choose). Mutation-check any test that passes first run. Pinned-wording tests edited to new wording. Checkpoint rounds change no files unless a gate is red. Delete store keyed by session, not account. Successful delete keeps its mark; failure clears it. Stop not met: Row 23 PARTIAL, streak 0 of 10.

## Gotchas
Node 22.23.5 at ~/.nvm/versions/node/v22.23.5/bin. Jest --ci, perl alarm (no timeout command), TZ Australia/Adelaide. Run Jest from repo root (@/ paths). Go and verify need LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable. reactCompiler on: mocked hooks must be stores. Module-level stores persist across tests: reset in beforeEach. phase14Regression pins screen source text. Simulator AA9F02B4-2BA9-4651-973D-8733ABA5A6AC. Logs in /tmp/lume-soak/. Running only named test files missed a regression once: checkpoints matter.