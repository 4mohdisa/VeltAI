Handover: Lume Phase 4, row 31 soak, rounds 1639 to 1653

Status
No new PHASE4_ROWS.md rows were built this session. 40 of 41 rows are BUILT; row 31 (soak and bug hunt) stays PARTIAL. It exits after 10 rounds in a row with no new bug and every gate green. The last bugs were fixed in 1642 and 1643, and rounds 1644 to 1653 found none, so that is 10 clean rounds. The last full green gate was round 1650 (npm run verify: 642 suites, 5,433 tests, Go race uncached, migrations, lint, secrets scan, manifest). Since then only tests were added and tsc passed. Run one more full checkpoint (round 1655 in the notes) before marking row 31 BUILT. Nothing is in progress.

Bugs fixed (each with a test and a mutation check)
- 1642: the label scan prefilled kcal per serving was rounded twice (src/app/food/label-scan.tsx:93). The round 1594 pin moved from 1 kcal to 0 kcal.
- 1643: label scan saved unrounded kcal (cal × qty) while the review showed the rounded total (label-scan.tsx:201). It now saves Math.round.

Tests added
- src/__tests__/render/gymMonthPaging.render.test.tsx (1639, 1651)
- src/__tests__/foodRescale.property.test.ts (1641)
- src/__tests__/property/scaling.property.test.ts (1646)
- src/__tests__/property/per100gRescale.property.test.ts (1652)
- labelScan.numbers.render.test.tsx: new tests in 1642, 1643 and 1645

Decisions
- Pin literal values, never the shared helper on both sides.
- Mutation check every test that passes on its first run; every test must fail under at least one mutation.
- Kcal is whole on both per 100 g scalers, so additivity allows 1 kcal; macros use 0.05.
- Label scan macros are saved unrounded and shown in whole grams, as everywhere else.
- Label scan ml stored as quantityG is a data model decision (DECISIONS_LOG.md:17882) and is not to be fixed.

Gotchas
- Node 22.23.5, TZ=Australia/Adelaide, jest --ci. Go needs LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable.
- verify:go uses -count=1 and includes tests/ai_live. It skips unless LUME_TEST_LIVE_AI=1, so keep that variable unset.
- A plain go test run can return cached results; use -count=1.
- Both scalers live in src/lib/food/ (detailRescale.ts:14, recipeIngredient.ts:24), not src/lib/data/.
- Make mutations with the Edit tool, back up to /tmp/lume-soak first, and confirm with cmp.
- loop/NOTES_phase4.md changes outside our edits; never edit it.

Parked, not fixed
- followToday() then selectedFoodDate() repeats in quick-add.tsx, label-scan.tsx, SavedMealsList.tsx and RecipesList.tsx. The 1650 checkpoint is done, so this is next.
- Per 100 g maths is duplicated in detailRescale.ts:14 and recipeIngredient.ts:24.
- label-scan.tsx has a local SLOTS list (:47; mappers.ts already exports SLOTS) and a local round1 (:49).
- The "read again when the day changes" code repeats in calendar.tsx:38, (tabs)/gym.tsx:118 and (tabs)/index.tsx:95.
- Test-only:
  - range and forEachCase repeat across four property files.
  - The servings stepper lookup repeats three times in labelScan.numbers.render.test.tsx.
  - That file never unmounts its screens.
- Barcode serving rounding at detail.tsx:271.
- Pull to refresh on the Food tab blanks rows to skeletons.
- Waiting on Isa: the Meals today date source (nutrition.tsx:73), and installing Maestro (method 2 is deferred until then).