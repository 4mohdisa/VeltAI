Handover: Lume Phase 4, row 31 soak, rounds 1622 to 1638

Status
This session built no new PHASE4_ROWS.md rows. All work was row 31 (soak and bug hunt), which stays PARTIAL. It exits when 10 rounds in a row find no new bug and every gate is green, and bugs were found in 1623, 1630, 1632 and 1638. No surface is in progress. The next full checkpoint is round 1640.

Bugs fixed, each with a test and a mutation check
- 1623: today's fibre counted scans under review or failed. src/lib/data/summaryCards.ts fibreTotal now uses countsInTotals. Test: src/__tests__/fibrePipeline.test.ts.
- 1630: a double tap on My dishes stacked two detail sheets. src/app/food/saved.tsx uses usePushOnce. Test: savedDishOpenOnce.render.test.tsx.
- 1632: Food tab subtotals and the calories card counted failed scans. src/app/(tabs)/food.tsx sums with countsInTotals; failed rows stay visible, muted. Test: foodTabTotalsSkipFailedScan.render.test.tsx.
- 1638: Summary pushed its streak, Macros and Plan screens on every tap. src/app/(tabs)/index.tsx uses usePushOnce. Test: summaryOpenOnce.render.test.tsx.

New pins with no bug found: foodDetailServingSave.render.test.tsx (1628), newRecipeIngredientsSave.render.test.tsx (1631), mealLogDay.render.test.tsx (1636). Render tests are in src/__tests__/render/.

Decisions
- Fix totals at the sums, not the list filter, so failed scans stay visible.
- Pin expected rounding with literal values, not the shared helper, so a mutation can't move both sides.
- An edited recipe ingredient rescales from its stored whole kcal. This is the existing accepted behaviour, so the test was corrected and the code left alone.
- Every round's result goes in loop/DECISIONS_LOG.md.

Parked, not fixed
- followToday() then selectedFoodDate() repeats in quick-add.tsx, label-scan.tsx, SavedMealsList.tsx and RecipesList.tsx. Share it after the 1640 checkpoint.
- Comments in saved.tsx, RecipesList.tsx and SavedMealsList.tsx say logs go to "today"; they go to the Food tab's shown day.
- summaryCards.ts fibreTotal returns items and withFibre, which only tests read.
- Barcode first serving scales at exact grams but saves grams rounded to 1 decimal (detail.tsx:271).
- Pull to refresh on the Food tab blanks cached rows to skeletons.
- Waiting on Isa: the Meals today date source at nutrition.tsx:73.

Gotchas
- Use Node 22.23.5 (~/.nvm/versions/node/v22.23.5/bin) with TZ=Australia/Adelaide.
- zsh doesn't split $VAR file lists; build them inside bash -c or from a file.
- grep doesn't understand \x27. Use grep -F -f with a pattern file.
- allText fails on scroll screens with pull to refresh (circular JSON). Use findAll.
- usePushOnce needs useFocusEffect in any local expo-router mock.
- Use perl alarm on long runs and write logs to /tmp/lume-soak/.

Suggested next: round 1639, method 2, a Gym tab month paging behaviour test.