# Lume Loop Notes: Phase 4 (round 1595)
Goal: every row BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never run git. Owner steps: OWNER_CHECKS_phase4.md.
Rules: English only (es, fr untouched). Never ask, prettier --write or jest -u. One follow-up per flagged task, then park. Simulator only in rows 23 and soak. Prompts end with DONE, CHECKED, BLOCKED, NEXT. Prompts must state the loop/phase4 branch rule first (a prompt without it was rejected at 1594).

## Status
41 rows: 39 BUILT (owner check pending: 20, 23, 26, 27, 32; 33 partial), 2 PARTIAL (23 no Maestro run, 31 soak). None EXACT, none DIFFERENT.

## Row 31 soak
Clean streak: 0 of 10. Last fix 1593: recipe edit per-100 g sum uses basisOf.
Fixed since 1577: saved dish save after close; double tap delete; clampCalories via withCalorieFloor; recent foods from basisOf; recipe kcal per 100 g via formatNumber; recipe.render uses mountHook; ingredientFrom in src/lib/food/recipeIngredient.ts; detail rescale in src/lib/food/detailRescale.ts.
1594: label-scan.tsx left unchanged (kcal rounded twice; Isa decides). Pin in labelScan.numbers.render.test.tsx passes on unchanged code.
Last green checkpoint: 1589 (tsc 0, Jest 628 suites, 5246 tests, Go race 50 ok, verify 0).
Plan: 1595 barcode seed in detail.tsx near line 273 (check rounding first; move only if it matches the shared helper, else pin and park). 1596 full checkpoint. Then merge rescale property files, fibre property test, review.
Exit: gates green, Row 23 BUILT (owner check pending) once flows written, 10 clean rounds in a row.

## Spotted, not fixed (parked)
Label scan kcal rounded twice (Isa decision 4). Label scan serving edit does not rescale figures (may be intended).
Rounded kcal per 100 g in recents compounds when a recipe scales it.
Duplicates: local-date builder written 4 times; CALORIE_TARGET_MIN used only by a pinning test; five rescale property files could merge; rescale helper ignores fibre.
Detail sheet can open a second delete confirm (second Delete ignored).

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec. Run live scan; rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro; set E2E_EMAIL. Row 23 flows written; run blocked.
3. Owner steps in OWNER_CHECKS; hosted migrations first.
4. Decide: label scan kcal rounding (keep twice, or treat as bug and pin 1 kcal to 0).
5. Decide: serving drift (per-100 g basis on logged rows, or accept), incl. rounded kcal compounding.
6. Decide: server PUT /api/goals 1200 floor when sex unknown vs app 1500 (goals.go:405).
7. Decide: Meals today (nutrition.tsx:73) lists Food tab day; ring uses today.
8. Decide batch: double tap log; food search server clamp; negative or unreadable macros; blank or zero serving; 0 reps; rename after timeout; oz and slice units; uncapped decimal overflow; as-logged chip rounding; '1,000' parsing; decimal comma in whole-number pad; server food name length.
9. Allow moving seedOf and unitOf into a pure module?
10. Row 33: ranked ChatGPT fixes come back as rows.
11. Exercise-progress labels all weights kg; needs progress unit and lb key.
12. Win back: Back goes to Home; point it at Subscription too?
13. Saved foods Add: double tap guard?
14. Saved food refused with a 4xx other than 401 stays local, no message. Show an error?
15. Food tab has no undo after delete or edit. Product question.

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, blank macro as 0 g, non-ASCII digits, minus sign, unknown units, 0 g save, whole-gram chips. Owner: Clerk, SDK 57, npm audit, nested screens.

## Parked
Food sheet double tap can open a second confirm. MorningBriefCard hard-coded English (do not translate). Row 33 groups 3 to 13. Test tidy: slim numberEntryBarProperties, round1 copied thrice, rename customFoodValues.ts, goalProperties own generator (use shared pickFrom). Console noise. Food logs GET timeout in full runs. Gym leave alert Save; sign in dots; weight caption codes; lone '.' in boxes; ring skeleton follows Food tab day. Data: label scan ml as quantityG; mixed-unit muscle totals; heaviest set reps; createTemplate bounds; plan UTC fallback; 400+ digit decimals; best set window; withCalorieFloor decimal above floor (corrupt record only). TodayCard focus revalidate test. detail.tsx hand-checks session and mounted flag (kept: failure toast must show after close).

## Decisions
Calorie floor 1500 (1200 female), one helper withCalorieFloor, also used by clampCalories. Stored calorie target raised, never lowered, on sex change. Deletion: Clerk first; 404 = deleted. Double tap guards: food sheet reuses its done flag; SwipeableRow opens one confirm at a time. AI consent per account. Only purchases.ts imports RevenueCat. No values in analytics; analytics and notifications off by default. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Saved foods kept on 401. Unsent saves kept after expiry. Check queueSession() before toast or navigation after a waiting write. Whole-number mode: comma is thousands; '1,000' reads 1. Uncapped decimals pinned unset. No Idempotency-Key without Isa. seededPick, not fast-check. Pin pure design choices in tests. Double push fixed with usePushOnce. Background reads fail silently; load or refetch shows error. Win back Back keeps home fallback. Mutation-check any test that passes first run. Pinned-wording tests edited to new wording. Checkpoint rounds change no files unless a gate is red. New bug gets failing test first. Basis rounding drift: pinned limit 0.5 + 0.5 x (original g / new g) kcal. Shared rescale helper in src/__tests__/helpers/servingRescale.ts. Rescale maths in src/lib/food/detailRescale.ts. Recipe edit rounds half kcal up like the add path. Pin current rounding behaviour; never widen a limit to hide a bug. Jev advisory only; brief forbids asking. 1595: barcode seed; if it differs from the shared helper, pin and park. Round 1595 prompt restates the loop/phase4 branch rule and forbids state-changing git.

## Gotchas
Node 22.23.5 at ~/.nvm/versions/node/v22.23.5/bin. Jest --ci, perl alarm, TZ Australia/Adelaide. Run Jest from repo root inside bash -c; use --runTestsByPath. Go and verify need LUME_TEST_DATABASE_URL (postgres://localhost:5432/lume_test_local?sslmode=disable). reactCompiler on: mocked hooks must be stores; a test probe must not write module-level variables (use mountHook). Module-level stores persist across tests: reset in beforeEach. phase14Regression pins screen source text. Test files do not go in src/app. Simulator AA9F02B4-2BA9-4651-973D-8733ABA5A6AC. Logs in /tmp/lume-soak/. Exclude backend/.env from checksums. Run expo lint on changed files every round. Never run git; read .git/HEAD only.