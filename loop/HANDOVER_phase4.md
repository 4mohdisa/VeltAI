HANDOVER: Lume, branch loop/phase4, rounds 1576 to 1591

STATUS
No PHASE4_ROWS.md status changed: 39 of 41 rows are BUILT. Row 23 (no Maestro run) and Row 31 (soak) are PARTIAL. The Row 31 notes have lines up to round 1581. Rounds 1582 to 1591 have no note lines because those prompts forbade editing PHASE4_ROWS.md, so add them if a later prompt allows. Last full gates were at checkpoint 1589: tsc 0, Jest 628 suites and 5246 tests, 10 snapshots, Go race 50 ok, npm run verify exit 0 after a lint fix.

BUILT (each fix had a failing test first and a mutation check)
- 1577: a saved dish save that lands after the sheet closed no longer goes back twice (food/detail.tsx, which now uses useMounted).
- 1579: double tap on Delete. The detail sheet reuses its done guard; SwipeableRow opens one confirm at a time and clears it on Cancel or Delete.
- 1580: clampCalories now goes through withCalorieFloor.
- 1586: recent foods (useFoodSearch in src/lib/data/hooks.ts) come from basisOf and skip rows with no weight. basisOf accepts any row with the five figures.
- 1587: the recipe search formats kcal per 100 g with formatNumber.
- 1589: recentFoodsBasis.render.test.tsx uses mountHook (it was a lint error).
- 1591: ingredientFrom moved to src/lib/food/recipeIngredient.ts.
- Property tests: src/lib/food/{detailSubject.property, detailSubjectRescale.property, basisRescaleProperties, servingRescaleProperties}.test.ts. The shared model is in src/__tests__/helpers/servingRescale.ts.

IN PROGRESS
Nothing open. Next suggested step: move the recipe edit path (editRow's per-100 g sum in new-recipe.tsx) onto basisOf, and move the detail sheet's rescale step (applyGrams and num in detail.tsx) into src/lib/food, so the test helper drops its mirrors.

DECISIONS
- Pin current rounding behaviour. Never widen a limit to hide a bug.
- Mutation checks on scratch copies or with backups, restore confirmed by cmp.
- Test files never go in src/app (expo-router would treat them as routes).
- The saved-food 4xx refusal is parked in OWNER_CHECKS_phase4.md, not fixed.

GOTCHAS
- Never run git; read .git/HEAD only.
- zsh does not split variables: use bash -c.
- Use perl alarm for timeouts. Logs go in /tmp/lume-soak/.
- verify needs LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable.
- Run expo lint on changed files every round. Targeted Jest runs missed a react-hooks/globals error until checkpoint 1589.
- Exclude backend/.env from checksums.

FOR ISA (parked)
- The serving drift, where basisOf rescales from rounded values.
- backend/internal/goals/goals.go:405 uses a 1200 kcal floor when sex is unknown; the app uses 1500.
- The saved-food 4xx refusal.

SPOTTED, NOT FIXED
- Per-100 g maths is repeated in label-scan.tsx and the barcode seed in detail.tsx.
- The local-date builder is written four times: isoDate, todayISO, api.ts morning brief, history.tsx.
- CALORIE_TARGET_MIN is used only by a test that pins it.
- Five rescale property test files could merge.
- The detail sheet can still open a second delete confirm (the second Delete is ignored).