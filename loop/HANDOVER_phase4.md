HANDOVER: Lume, branch loop/phase4, rounds 1592 to 1608

STATUS
PHASE4_ROWS.md was not edited. As far as I know, 39 of 41 rows are BUILT, and Rows 23 (no Maestro run) and 31 (soak) are PARTIAL. Row 31 notes are missing for rounds 1582 onward. Last full gates, checkpoint 1607: tsc 0, Jest 632 suites, 5,362 tests, 10 snapshots, Go race 50 ok (cached), verify 0. Round 1608 ran only targeted checks.

BUILT
- src/lib/date/localDate.ts holds the only isoDate, fromIso and addDays. foodDays.ts keeps weekOf, monthGrid and addMonths, with no re-exports.
- src/lib/food/detailRescale.ts holds rescaleServing, roundFigure and MACRO_PRECISION, used by detail.tsx.
- recipeIngredient.ts: ingredientFood (recipe edit through basisOf), also used by the barcode seed.
- Fixed: recipe edit half-kcal rounding; WeekStrip "Next week" passing today; the calendar next-month guard (compares YYYY-MM); setSelectedDate refuses future days.
- Pins with mutation checks: label scan, barcode seed, local-date copies, MyScheduleCard, SavedMealsList "days ago", the merged servingRescale.property.test.ts.
- Shared test helper src/__tests__/helpers/localDateCases.ts (Adelaide cases, setClock, runZone).

IN PROGRESS
Nothing. Next: checkpoint full gates (1608 touched 44 files).

DECISIONS
- Pin current rounding first. Never widen a limit. Swap to a shared helper only when outputs match.
- Every pin gets a mutation check, with the original restored from backup and confirmed by cmp.
- Tests never go in src/app; render tests go in src/__tests__/render.

GOTCHAS
- Never run git; read .git/HEAD only. Use bash -c, Node 22, TZ=Australia/Adelaide, perl alarm.
- Logs go in /tmp/lume-soak/. verify needs LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable.
- Targeted runs miss tests that check source text (phase14Regression broke in 1598), so run full gates after refactors.
- findAll on text matches each Text layer, so dedupe matches.
- Quoted heredocs break inside bash -c; use the Edit tool.
- localDate.pin.test.ts and foodStore.ts changed on disk outside my edits; check before editing.

FOR ISA
- Serving chips (rescaleServing) disagree with the barcode seed at .x5 edges: 22.5 g protein per 100 g at 6 g gives 1.4 at the seed but 1.3 from a chip.
- Label scan rounds kcal twice: 0.45 shows as 1.
- goals.go:405 floor (1200 vs 1500), the saved-food 4xx refusal, and the serving drift (all parked).

SPOTTED, NOT FIXED
- Label scan serving-size edit does not rescale the figures.
- foodDates.test.ts builds today itself.
- weekOf, monthGrid and addMonths could join localDate.ts.
- CALORIE_TARGET_MIN is used only by a pinning test.
- The rescale test helper only checks fibre one way.