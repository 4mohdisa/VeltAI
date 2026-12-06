# Lume Loop Notes: Phase 4 (round 1617)
Goal: every row BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never run state changing git (read .git/HEAD only). Owner steps: OWNER_CHECKS_phase4.md.
Rules: English only (es, fr untouched). Never ask. No prettier --write, no jest -u. One follow-up per flagged task, then park. Simulator only in row 23 and soak. Prompts end with DONE, CHECKED, BLOCKED, NEXT.

## Status
41 rows: 40 BUILT, 1 PARTIAL (31 soak). 0 EXACT, 0 DIFFERENT. Owner check pending: 20, 23, 26, 27, 32, 33. Row 23 BUILT with owner check pending (Maestro not installed).

## Row 31 soak
Clean streak: 1 (1613 checkpoint green). Rounds 1614, 1615 not counted (1614 fix unfinished, 1615 doc only). 1616 not counted (code read, no gate run beyond tsc).
Last checkpoint 1613: tsc 0, Jest 633 suites, 5391 tests, 10 snapshots, Go race 50 ok, verify 0, lint clean. Next checkpoint 1620.
A clean round = all gates green and no new bug. A new bug gets a failing test first and a mutation check.
Round log gaps: 1586, 1600, 1601 have no recorded fix; do not guess.
Recent fixes: 2.9 Targets hides protein and kcal without height or weight; saved dish save after close; double tap delete; clampCalories via withCalorieFloor; recipe kcal per 100 g; ingredientFrom in src/lib/food/recipeIngredient.ts; detail rescale in src/lib/food/detailRescale.ts; isoDate, fromIso, addDays in src/lib/date/localDate.ts; future day refused in foodStore; WeekStrip and calendar Next capped at today.
Queue: bug hunt on label-scan.tsx (1617, code reading). 1616 barcode-scan.tsx and detail.tsx: no new bug.

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec. Run live scan; rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro; set E2E_EMAIL. Row 23 run blocked.
3. Owner steps in OWNER_CHECKS; hosted migrations first.
4. Decide: label scan kcal rounding (keep twice, or pin 1 kcal to 0).
5. Decide: serving drift (per-100 g basis, or accept), incl. rounded kcal compounding.
6. Decide: chip versus barcode seed rounding at .x5 edges (22.5 g at 6 g: 1.4 seed, 1.3 chip).
7. Decide: PUT /api/goals 1200 floor when sex unknown (goals.go:405) vs app 1500.
8. Decide: Meals today (nutrition.tsx:73) lists Food tab day; ring uses today.
9. Decide batch: double tap log; food search server clamp; negative or unreadable macros; blank or zero serving; 0 reps; rename after timeout; oz and slice units; uncapped decimal overflow; as-logged chip rounding; '1,000' parsing; decimal comma in whole-number pad; server food name length.
10. Allow moving seedOf and unitOf into a pure module?
11. Row 33: ranked ChatGPT fixes come back as rows.
12. Exercise-progress labels all weights kg; needs progress unit and lb key.
13. Win back: Back goes to Home; point it at Subscription too?
14. Saved foods Add: double tap guard?
15. Saved food refused with a 4xx other than 401 stays local, no message. Show an error?
16. Food tab has no undo after delete or edit. Product question.
17. Barcode 'Photograph label' passes a time-of-day slot when no meal was chosen (slotFromParam(undefined)). Minor; confirm intent.

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, blank macro as 0 g, non-ASCII digits, minus sign, unknown units, 0 g save, whole-gram chips. Owner: Clerk, SDK 57, npm audit, nested screens. Row 33: seeded recapture (Clerk dev key or local auth bypass), tap tool approval, legal review text, support address on 6.7. Scripts live in /tmp/lume-soak/pack (lost on reboot).

## Parked
Detail sheet rescale to src/lib/food. Source-text tests to behaviour checks. Label scan kcal rounded twice. Label scan serving edit does not rescale figures. Per-100 g maths repeated in label-scan.tsx and detail.tsx. CALORIE_TARGET_MIN used only by a pinning test. Detail sheet second delete confirm (second confirm deletes nothing). MorningBriefCard hard-coded English. Test tidy: foodDates.test.ts own today(); weekOf, monthGrid, addMonths to localDate.ts; fibre one way; merge property files; round1 copied thrice; rename customFoodValues.ts. Local-date builder in api.ts and history.tsx. Console noise (84 gesture worklet warnings, useApiHarness.ts). Food logs GET timeout in full runs. Gym leave alert Save; sign in dots; weight caption codes; lone '.' in boxes; ring skeleton follows Food tab day. Dev only hard-coded English on 'Simulate scan' and 'Unknown code'. Data: label scan ml as quantityG; mixed-unit muscle totals; heaviest set reps; createTemplate bounds; plan UTC fallback; 400+ digit decimals; best set window; withCalorieFloor decimal above floor; TodayCard focus revalidate test.

## Decisions
Calorie floor 1500 (1200 female), withCalorieFloor used by clampCalories. Calorie target raised, never lowered, on sex change. Deletion: Clerk first; 404 = deleted. Double tap guards: food sheet done flag; SwipeableRow one confirm at a time. AI consent per account. Only purchases.ts imports RevenueCat. No values in analytics; analytics and notifications off by default. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Saved foods kept on 401. Unsent saves kept after expiry. Check queueSession() before toast or navigation after a waiting write. Whole-number mode: comma is thousands; '1,000' reads 1. Uncapped decimals pinned unset. No Idempotency-Key without Isa. seededPick, not fast-check. Pin pure design choices in tests. usePushOnce prevents double push. Background reads fail silently; load or refetch shows error. Win back Back keeps home fallback. Mutation-check any test that passes first run. Pinned-wording tests edited to new wording. Checkpoint rounds change no files unless a gate is red. Basis rounding drift: pinned limit 0.5 + 0.5 x (original g / new g) kcal. Shared rescale helper in src/__tests__/helpers/servingRescale.ts. Recipe edit rounds half kcal up. Barcode seed uses ingredientFrom. Pin current rounding; never widen a limit to hide a bug. Jev advisory only. Saved-food 4xx refusal parked in OWNER_CHECKS_phase4.md. Test files never in src/app. Row 33: PDF built from /tmp PNGs, raw PNGs not in repo; SCREEN_PACK/ gitignored. Row 23 BUILT (owner check pending). Onboarding targets without measurements show setup prompt, not computed figures. Round 1616 barcode read: no bug; loop flag on 1616 was a false alarm (tsc ran, exit 0). Round 1617 chose label-scan code read.

## Gotchas
Node 22.23.5, Jest --ci, TZ Australia/Adelaide. Go and verify need LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable. reactCompiler on: mocked hooks must be stores; probes use mountHook. Module-level stores persist: reset in beforeEach. Simulator AA9F02B4-2BA9-4651-973D-8733ABA5A6AC. Logs in /tmp/lume-soak/. Exclude backend/.env from checksums. zsh does not split variables: use bash -c. Targeted runs can miss react-hooks/globals errors and source-text tests; checkpoint catches them. findAll on text matches each Text layer: dedupe. Quoted heredocs break inside bash -c; use the Edit tool.