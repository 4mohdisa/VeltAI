# Lume Loop Notes: Phase 4 (round 1650)
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. No git state changes by Claude Code. Owner steps in OWNER_CHECKS_phase4.md.
Rules: English only (es, fr untouched). Never ask. No prettier --write, no jest -u. One follow-up per flagged task, then park. Simulator only in row 23 and soak. Prompts end with DONE, CHECKED, BLOCKED, NEXT. Every prompt states the branch rule. Max 8 steps per prompt (Isa 26 Nov); 5 used so far.

## Status
41 rows: 40 BUILT, 1 PARTIAL (31 soak). 0 EXACT, 0 DIFFERENT. Owner check pending: 20, 23, 26, 27, 32, 33.

## Row 31 soak
Clean streak: 4 of 10 (1645 to 1649). 1649 was flagged (tsc only, no Jest). 1650 is the checkpoint that closes it; if green, streak becomes 5 of 10.
Fixed: 1623 fibre counts scans. 1630 My dishes double tap. 1632 failed scans in Food totals. 1638 Summary double push. 1642 label scan kcal double rounding. 1643 label scan saved kcal.
Last green checkpoint 1647: Jest 642 suites, 5433 tests; Go 49 packages ok; migrations ok; lint, secrets scan, manifest OK.
1649: label scan serving unit path reviewed, 0 bugs, no source change.
1650: full checkpoint (verify, full Jest, Go race, secrets scan) to close flagged 1649. Then method 2 when Maestro is installed.
Round log gaps 1586, 1600, 1601: no recorded fix. Do not guess.

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec. Run live scan; rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro; set E2E_EMAIL (row 23).
3. Owner steps in OWNER_CHECKS; hosted migrations first.
4. Rounding: label scan kcal; serving drift; chip vs barcode at .x5 edges. Label scan ml saved as quantityG (DECISIONS_LOG.md:17882).
5. goals.go:405 floor 1200 when sex unknown vs app 1500.
6. Meals today (nutrition.tsx:73) lists the Food tab day; ring uses today. Waiting on Isa.
7. Product: no undo after Food tab delete or edit; barcode 'Photograph label' passes time-of-day slot; saved foods 4xx shows no message; win back Back goes to Home; exercise progress labels all kg.

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, blank macro as 0 g, non-ASCII digits, minus sign, unknown units, 0 g save, whole-gram chips. Owner: Clerk, SDK 57, npm audit, nested screens. Row 33: seeded recapture (Clerk dev key or local auth bypass), tap tool approval, legal review text, support address on 6.7 screen.

## Parked
Share followToday() then selectedFoodDate() in foodStore.ts, quick-add.tsx, label-scan.tsx, SavedMealsList.tsx, RecipesList.tsx (after 1650 checkpoint). 'Today' comments in RecipesList, SavedMealsList, saved.tsx. Unused items and withFibre in summaryCards.ts:92-105. Detail sheet rescale to src/lib/food. Barcode first serving saves grams to 1 dp (detail.tsx:271). Per-100 g maths repeated in detailRescale.ts:14 and recipeIngredient.ts:24. Label scan ml as quantityG. Food tab pull to refresh blanks rows to skeletons. Macros '1g' label on empty week. roundFigure rounds a typed 0.04 g to 0 (typing only). Duplicate local round1 in label-scan.tsx:49 (also onboarding/measurements.tsx:29). Duplicate meal slot list label-scan.tsx:47 (mappers.ts exports SLOTS). Duplicate read-again-on-day-change code in calendar.tsx:38, (tabs)/gym.tsx:118, (tabs)/index.tsx:95. Test duplicates: servings stepper lookup in labelScan.numbers.render.test.tsx; range, forEachCase and per 100 g lists in foodRescale.property, property/scaling.property and lib/food/servingRescale.property tests (helpers/servingRescale.ts could hold them). Data: mixed-unit muscle totals; heaviest set reps; plan UTC fallback; best set window; withCalorieFloor decimal.

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Deletion: Clerk first; 404 = deleted. Double tap guards: food sheet done flag; SwipeableRow one confirm at a time; usePushOnce on My dishes and Summary. AI consent per account. Only purchases.ts imports RevenueCat. No values in analytics; analytics and notifications off by default. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Saved foods and unsent saves kept after expiry or 401. Whole-number mode: comma is thousands. Uncapped decimals pinned unset. No Idempotency-Key without Isa. seededPick, not fast-check. Pin current rounding; never widen a limit to hide a bug. Mutation-check any test that passes first run. Checkpoint rounds change no files unless a gate is red. Row 33: PDF built from /tmp PNGs; SCREEN_PACK/ gitignored. Jev advisory only; overruled by never ask rule. 1650: prompt rejected for 6 steps; rewritten with 5.

## Gotchas
Node 22.23.5, Jest --ci, TZ Australia/Adelaide. Go and verify need LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable. Module-level stores persist: reset in beforeEach. Simulator AA9F02B4-2BA9-4651-973D-8733ABA5A6AC. Logs in /tmp/lume-soak/. Use bash -c; use the Edit tool for quoted heredocs. Targeted runs miss react-hooks/globals errors; checkpoint catches them. findAll on text matches every Text layer: dedupe. allText fails on scroll screens with pull to refresh (use findAll). usePushOnce needs useFocusEffect in local router mocks. grep: use grep -F -f with a pattern file. Never run git state changes. localDate.pin.test.ts and foodStore.ts can change on disk outside our edits: check before editing.