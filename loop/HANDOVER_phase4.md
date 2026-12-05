HANDOVER: Lume, branch loop/phase4, rounds 1478 to 1499

STATUS
PHASE4_ROWS.md is unchanged this session: no row changed status. 31 rows are BUILT (owner check pending on 20, 23, 26, 27 and 32; row 33 partial). Rows 23 (no Maestro) and 31 (soak) are PARTIAL. Last checkpoint (round 1494) was green: tsc 0 errors, Jest 597 suites and 5,123 tests, Go race 49 packages, migrations 10 tests, secrets scan clean, manifest OK.

BUILT THIS SESSION
- 1484: label scan capture double tap fixed with a capturing ref (src/app/food/label-scan.tsx). Test: src/__tests__/labelScan.captureDoublePress.render.test.tsx.
- 1488: presetsFor drops non-finite chips (src/lib/food/detailSubject.ts). Test: src/__tests__/presetsFor.finite.test.ts. One test in detailSubject.property.test.ts that had pinned the Infinity chip was updated to the fixed behaviour.
- 1490: scripts/require-local-test-db.js replaces the .mjs guard. It now also refuses a database name outside lume_test* or lume_local*, and exports testDbProblem. Test: src/__tests__/requireLocalTestDb.test.ts.
- Property tests added: labelParser.property.test.ts, a two-seed block in numberEntryProperties.property.test.ts, and dayTotalsDst.adelaide and dayTotalsDst.utc test files sharing helpers/dayTotalsDstProperties.ts.
- README Test section counts updated.

IN PROGRESS
Nothing open.

DECISIONS
- Pin design choices in tests rather than change behaviour.
- New strings English only.
- Use seededPick, not fast-check.
- A new bug gets a failing test first.
- todayISO dedupe dropped: mappers.ts importing foodDays.ts would create the import cycle mappers.ts, foodDays.ts, offline/queue.ts, api.ts, back to mappers.ts.

GOTCHAS
- Never run git; read .git/HEAD.
- Node 22 at ~/.nvm/versions/node/v22.23.5/bin.
- Jest: --ci, inside a perl alarm, TZ=Australia/Adelaide, through bash -c, never -u.
- verify needs LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable, or the Go gate stops.
- Changing process.env.TZ partway through a Jest file never reaches Date. Use one file per zone with timeZoneEnvironment.js.
- reactCompiler is on: mocked hooks in render tests must be stores (useSyncExternalStore).
- The loop script also rewrites loop/NOTES_phase4.md; re-read it before editing.

BLOCKED ON ISA
- "Meals today" on src/app/dashboard/nutrition.tsx:73 lists the Food tab's chosen day while the ring and totals use today. nutritionMealsToday.render.test.tsx marks it as an expected failure. Not yet in the Decide list.
- Existing Decide list in loop/NOTES_phase4.md, including '1,000' parsing and a decimal comma in a whole-number pad ('12,5' reads as 125).

SPOTTED, NOT FIXED
- No server length limit on food names (food logs and saved foods).
- todayISO copies isoDate.
- Four overlapping parser property files.
- The ring's loading skeleton follows the Food tab's chosen day, not today.

NEXT
Add the "Meals today" decision to the Decide list in loop/NOTES_phase4.md, then continue the Row 31 soak.