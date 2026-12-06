# Lume Loop Notes: Phase 4 (round 1611)
Goal: every row BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never run state changing git (read .git/HEAD only). Owner steps: OWNER_CHECKS_phase4.md.
Rules: English only (es, fr untouched). Never ask. No prettier --write, no jest -u. One follow-up per flagged task, then park. Simulator only in rows 23 and soak. Prompts max 5 numbered steps. Prompts end with DONE, CHECKED, BLOCKED, NEXT.

## Order now
1. Row 33 round 2 of 20: SCREEN_PACK.md, gitignore entry, owner checks. Row 33 is BUILT with owner check pending once done.
2. Soak row 31: checkpoint every 8 rounds (next 1617).
3. Queue for soak: 2.9 Targets zero protein with empty measurements (failing test first).

## Status
41 rows: 40 BUILT (owner check pending: 20, 23, 26, 27, 32, 33), 1 PARTIAL (31 soak). None EXACT, none DIFFERENT.

## Row 31 soak
Clean streak: 2 of 10 (1609 green, no new bug). Checkpoint 1609: tsc 0, Jest 632 suites, 5386 tests, 10 snapshots, Go race 50 ok, verify 0, lint clean.
A clean round = all gates green and no new bug. A new bug gets a failing test first.
Recent fixes: saved dish save after close; double tap delete; clampCalories via withCalorieFloor; recipe kcal per 100 g; ingredientFrom in src/lib/food/recipeIngredient.ts; detail rescale in src/lib/food/detailRescale.ts; isoDate, fromIso, addDays in src/lib/date/localDate.ts; future day refused in foodStore; WeekStrip and calendar Next capped at today.

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec. Run live scan; rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro; set E2E_EMAIL. Row 23 run blocked.
3. Owner steps in OWNER_CHECKS; hosted migrations first.
4. Decide: label scan kcal rounding (keep twice, or pin 1 kcal to 0).
5. Decide: serving drift (per-100 g basis on logged rows, or accept), incl. rounded kcal compounding.
6. Decide: chip versus barcode seed rounding at .x5 edges.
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

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, blank macro as 0 g, non-ASCII digits, minus sign, unknown units, 0 g save, whole-gram chips. Owner: Clerk, SDK 57, npm audit, nested screens. Row 33 seeded recapture (Clerk dev key, sign in path), tap tool approval, legal review text, support address on 6.7.

## Parked
Detail sheet rescale (applyGrams, num in detail.tsx) to src/lib/food. Source-text tests (phase14Regression, sheetVariant, scanConfidence) to behaviour checks. Label scan kcal rounded twice. Label scan serving edit does not rescale figures. Per-100 g maths repeated in label-scan.tsx and detail.tsx seed. CALORIE_TARGET_MIN used only by a pinning test. Detail sheet can open a second delete confirm. MorningBriefCard hard-coded English (do not translate). Row 33 groups 3 to 13 (ChatGPT fixes). Test tidy: foodDates.test.ts builds its own today(); weekOf, monthGrid, addMonths could join localDate.ts; rescale helper checks fibre one way; five rescale property files could merge; slim numberEntryBarProperties; round1 copied thrice; rename customFoodValues.ts. Local-date builder in api.ts morning brief and history.tsx (use isoDate). Console noise, incl. 84 gesture handler worklet warnings from useApiHarness.ts. Food logs GET timeout in full runs. Gym leave alert Save; sign in dots; weight caption codes; lone '.' in boxes; ring skeleton follows Food tab day. Data: label scan ml as quantityG; mixed-unit muscle totals; heaviest set reps; createTemplate bounds; plan UTC fallback; 400+ digit decimals; best set window; withCalorieFloor decimal above floor (corrupt record only). TodayCard focus revalidate test. SCREEN_PACK: 2.9 Targets shows 0 g protein with empty measurements.

## Decisions
Calorie floor 1500 (1200 female), one helper withCalorieFloor, also used by clampCalories. Stored calorie target raised, never lowered, on sex change. Deletion: Clerk first; 404 = deleted. Double tap guards: food sheet reuses its done flag; SwipeableRow opens one confirm at a time. AI consent per account. Only purchases.ts imports RevenueCat. No values in analytics; analytics and notifications off by default. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Saved foods kept on 401. Unsent saves kept after expiry. Check queueSession() before toast or navigation after a waiting write. Whole-number mode: comma is thousands; '1,000' reads 1. Uncapped decimals pinned unset. No Idempotency-Key without Isa. seededPick, not fast-check. Pin pure design choices in tests. usePushOnce prevents double push. Background reads fail silently; load or refetch shows error. Win back Back keeps home fallback. Mutation-check any test that passes first run. Pinned-wording tests edited to new wording. Checkpoint rounds change no files unless a gate is red. Basis rounding drift: pinned limit 0.5 + 0.5 x (original g / new g) kcal. Shared rescale helper in src/__tests__/helpers/servingRescale.ts. Recipe edit rounds half kcal up. Barcode seed uses ingredientFrom. Pin current rounding; never widen a limit to hide a bug. Jev advisory only. Saved-food 4xx refusal parked in OWNER_CHECKS_phase4.md, not fixed. Row 23 BUILT (owner check pending). Test files never in src/app. Prompt step limit 5. Row 33 screen pack: PDF built from /tmp PNGs, raw PNGs not in repo; SCREEN_PACK/ gitignored. Round 1611: Row 33 round 2 chosen (spec files and gitignore).

## Gotchas
Node 22.23.5 at ~/.nvm/versions/node/v22.23.5/bin. Jest --ci, perl alarm, TZ Australia/Adelaide. Use --runTestsByPath for targeted runs. Go and verify need LUME_TEST_DATABASE_URL (postgres://localhost:5432/lume_test_local?sslmode=disable). reactCompiler on: mocked hooks must be stores; test probes use mountHook. Module-level stores persist across tests: reset in beforeEach. Simulator AA9F02B4-2BA9-4651-973D-8733ABA5A6AC. Logs in /tmp/lume-soak/. Screenshots in /tmp/lume-soak/screens. Exclude backend/.env from checksums. zsh does not split variables: use bash -c. Targeted Jest runs can miss react-hooks/globals errors; checkpoint catches them. findAll on text matches each Text layer: dedupe. Source text tests break on wording changes: run full gates after refactors.