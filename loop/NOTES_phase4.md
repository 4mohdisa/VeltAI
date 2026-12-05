# Lume Loop Notes: Phase 4 (round 1602)
Goal: every row BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never run git (read .git/HEAD only). Owner steps: OWNER_CHECKS_phase4.md.
Rules: English only (es, fr untouched). Never ask, no prettier --write, no jest -u. One follow-up per flagged task, then park. Simulator only in rows 23 and soak. One screen or component per prompt (the loop rejects more). Prompts end with DONE, CHECKED, BLOCKED, NEXT.

## Status
41 rows: 40 BUILT (owner check pending: 20, 23, 26, 27, 32; 33 partial), 1 PARTIAL (31 soak). None EXACT, none DIFFERENT.

## Row 31 soak
Clean streak: 0 of 10. Round 1600 found local-day maths in MyScheduleCard.tsx:53 and SavedMealsList.tsx:42, so the streak restarted. Round 1601 fixed nothing (its prompt was rejected for covering two components). Count clean rounds from 1602.
Last green checkpoint: 1599 (tsc 0, Jest 628 suites, 5317 tests, 10 snapshots, Go race 50 ok, verify 0).
Fixed since 1577: saved dish save after close; double tap delete; clampCalories via withCalorieFloor; recent foods from basisOf; recipe kcal per 100 g via formatNumber; recipe.render uses mountHook; ingredientFrom in src/lib/food/recipeIngredient.ts; detail rescale in src/lib/food/detailRescale.ts; barcode seed uses ingredientFrom; rescale property tests; local date builder isoDate in src/lib/date/localDate.ts; phase14Regression claim 5 checks localDate.ts.
Exit: gates green, 10 clean rounds in a row.

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec. Run live scan; rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro; set E2E_EMAIL. Row 23 run blocked.
3. Owner steps in OWNER_CHECKS; hosted migrations first.
4. Decide: label scan kcal rounding (keep twice, or pin 1 kcal to 0).
5. Decide: serving drift (per-100 g basis on logged rows, or accept), including rounded kcal compounding.
6. Decide: chip versus seed rounding at .x5 edges.
7. Decide: server PUT /api/goals 1200 floor when sex unknown vs app 1500 (goals.go:405).
8. Decide: Meals today (nutrition.tsx:73) lists Food tab day; ring uses today.
9. Decide batch: double tap log; food search server clamp; negative or unreadable macros; blank or zero serving; 0 reps; rename after timeout; oz and slice units; uncapped decimal overflow; as-logged chip rounding; '1,000' parsing; decimal comma in whole-number pad; server food name length.
10. Allow moving seedOf and unitOf into a pure module?
11. Row 33: ranked ChatGPT fixes come back as rows.
12. Exercise-progress labels all weights kg; needs progress unit and lb key.
13. Win back: Back goes to Home; point it at Subscription too?
14. Saved foods Add: double tap guard?
15. Saved food refused with a 4xx other than 401 stays local, no message. Show an error?
16. Food tab has no undo after delete or edit. Product question.

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, blank macro as 0 g, non-ASCII digits, minus sign, unknown units, 0 g save, whole-gram chips. Owner: Clerk, SDK 57, npm audit, nested screens.

## Parked
Recipe edit path (new-recipe.tsx editRow) sums per-100 g itself; move to basisOf. Detail sheet rescale (applyGrams, num in detail.tsx) to move into src/lib/food. Source-text tests (phase14Regression) to move onto behaviour checks. Label scan kcal rounded twice. Label scan serving edit does not rescale figures. Rounded kcal per 100 g in recents compounds when a recipe scales it. Per-100 g maths repeated in label-scan.tsx and detail.tsx seed. CALORIE_TARGET_MIN used only by a pinning test. Detail sheet can open a second delete confirm. Food sheet double tap can open a second confirm. MorningBriefCard hard-coded English (do not translate). Row 33 groups 3 to 13. Test tidy: slim numberEntryBarProperties, round1 copied thrice, rename customFoodValues.ts, goalProperties own generator (use shared pickFrom). Console noise. Food logs GET timeout in full runs. Gym leave alert Save; sign in dots; weight caption codes; lone '.' in boxes; ring skeleton follows Food tab day. Data: label scan ml as quantityG; mixed-unit muscle totals; heaviest set reps; createTemplate bounds; plan UTC fallback; 400+ digit decimals; best set window; withCalorieFloor decimal above floor (corrupt record only). TodayCard focus revalidate test. detail.tsx hand-checks session and mounted flag (kept: failure toast must show after close). Five rescale property files could merge. Local-day maths in SavedMealsList.tsx:42 (round 1603). Local-day maths in MyScheduleCard.tsx:53 (round 1602, in progress).

## Decisions
Calorie floor 1500 (1200 female), one helper withCalorieFloor, also used by clampCalories. Stored calorie target raised, never lowered, on sex change. Deletion: Clerk first; 404 = deleted. Double tap guards: food sheet reuses its done flag; SwipeableRow opens one confirm at a time. AI consent per account. Only purchases.ts imports RevenueCat. No values in analytics; analytics and notifications off by default. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Saved foods kept on 401. Unsent saves kept after expiry. Check queueSession() before toast or navigation after a waiting write. Whole-number mode: comma is thousands; '1,000' reads 1. Uncapped decimals pinned unset. No Idempotency-Key without Isa. seededPick, not fast-check. Pin pure design choices in tests. Double push fixed with usePushOnce. Background reads fail silently; load or refetch shows error. Win back Back keeps home fallback. Mutation-check any test that passes first run. Pinned-wording tests edited to new wording. Checkpoint rounds change no files unless a gate is red. New bug gets failing test first. Basis rounding drift: pinned limit 0.5 + 0.5 x (original g / new g) kcal. Shared rescale helper in src/__tests__/helpers/servingRescale.ts. Rescale maths in src/lib/food/detailRescale.ts. Recipe edit rounds half kcal up like the add path. Barcode seed uses ingredientFrom. Pin current rounding behaviour; never widen a limit to hide a bug. Jev advisory only; brief forbids asking. Prompts restate the branch rule and forbid state-changing git. Saved-food 4xx refusal parked in OWNER_CHECKS_phase4.md, not fixed. Row 23 BUILT (owner check pending) in 1601. Round 1602: one component per prompt (MyScheduleCard first).

## Gotchas
Node 22.23.5 at ~/.nvm/versions/node/v22.23.5/bin. Jest --ci, perl alarm, TZ Australia/Adelaide. Run Jest from repo root inside bash -c; use --runTestsByPath for targeted runs. Go and verify need LUME_TEST_DATABASE_URL (postgres://localhost:5432/lume_test_local?sslmode=disable). reactCompiler on: mocked hooks must be stores; a test probe must not write module-level variables (use mountHook). Module-level stores persist across tests: reset in beforeEach. phase14Regression pins screen source text (fragile). Test files do not go in src/app. Simulator AA9F02B4-2BA9-4651-973D-8733ABA5A6AC. Logs in /tmp/lume-soak/. Exclude backend/.env from checksums. Run expo lint on changed files every round. zsh does not split variables: use bash -c. Targeted Jest runs can miss react-hooks/globals errors; checkpoint catches them.