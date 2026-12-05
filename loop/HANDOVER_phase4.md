HANDOVER: Lume, branch loop/phase4, Row 31 (soak and bug hunt), rounds 1416 to 1433

STATUS
No PHASE4_ROWS.md row changed status. Rows are 38 BUILT, Row 23 PARTIAL, Row 31 PARTIAL, Row 33 DIFFERENT; none EXACT. Nothing is in progress. Clean bug-hunt rounds in a row: 0 of 10, reset by the 1433 bug fix.
Checkpoint 1426: tsc 0; Jest 582 suites, 5,014 tests, 10 snapshots; Go -race 50 ok; ESLint 0. Later rounds ran only targeted tests. The Row 31 log now covers rounds 1278 to 1403 (backfilled in round 1431).

BUILT (rounds 1416 to 1433)
- 1416: a freeze records the day the server returns (gymStore.ts, mutations.ts).
- closeOrFallback in src/lib/nav.ts takes no router parameter.
- 1418: a NaN total gets labelScan.amountNotNumber (src/lib/food/entryLimits.ts).
- 1421: the Food tab search "+" runs the entry-limit check.
- 1422, 1424, 1425: one shared parser in src/lib/food/customFoodValues.ts (typedNumber, typedFigure), used by custom-food.tsx and label-scan.tsx. Negative or unreadable macros are refused; blank macros read as 0.
- 1433: label scan refuses a blank, unreadable or zero serving size (labelScan.servingSizeNeeded) instead of logging 100 g.
- Property tests: entryLimitProperties, customFoodParse.property, labelScanAmount.property, foodValueParse.property.

DECISIONS
- New strings are English only and go on the ENGLISH_ONLY list in src/__tests__/localeParity.test.ts.
- fast-check is not installed; use src/__tests__/helpers/seededPick.ts and add no dependency.
- A comma is always a decimal point in food figures. Blank macros read as 0. Both conflict with properties requested in round 1429 and are parked for Isa.
- Refactor, verification, housekeeping and checkpoint rounds do not count toward Row 31.

BLOCKED ON ISA
- Confirm the refusal of negative or unreadable macros and of a bad serving size.
- es and fr text for labelScan.amountNotNumber, amountNegative and servingSizeNeeded.
- Blank macro values and "1,000" read as 1.
- A server clamp for Open Food Facts and USDA search figures.
- Earlier items: Idempotency-Key, double-tap logs on recipes and saved meals, backend deploy.

SPOTTED, NOT FIXED
- loop/NOTES_phase4.md says every row is BUILT except Row 31; the table also has Row 23 PARTIAL and Row 33 DIFFERENT.
- Three overlapping parser property files.
- The customFoodValues.ts name is misleading (parked).
- round1 is copied in label scan, onboarding measurements and the Food tab.
- addExerciseToTemplate can add an exercise twice after a failure.
- useCreateOnce misses a rename made between a timeout and the retry.
- After a freeze, the local lastGymDate stays yesterday.

GOTCHAS
- Never run git; read .git/HEAD. Node 22: ~/.nvm/versions/node/v22.23.5/bin.
- Jest: --ci inside a perl alarm, TZ=Australia/Adelaide, never -u, never prettier --write.
- Go: LUME_TEST_DATABASE_URL='postgres://localhost:5432/lume_test_local?sslmode=disable', -race -count=1.
- A test that imports React Native must be named *.render.test.tsx.
- zsh does not word-split $VARS; use bash -c for file lists.
- Prove each fix: remove it, see the test fail, restore, compare SHA-256.
- Leave the .bak files in /tmp alone.
- The checkpoint is due at 1435.