HANDOVER: Lume, branch loop/phase4, Row 31 (soak and bug hunt), rounds 1279 to 1293

STATUS
No PHASE4_ROWS.md row was newly built. Every row is BUILT, none EXACT. Row 31 stays PARTIAL. The exit counter in loop/NOTES_phase4.md says 0 of 10 clean rounds since bug 1291. Bugs 1292 and 1293 are fixed in code but are not yet recorded in the notes. Nothing is in progress.

BUILT
- 1281: gymRange.ts LastSets carries weight_unit. session.tsx seedOf(row) merges the last session over the plan for set prefill, saved unit and Add set.
- 1284: log-session.tsx celebration volume uses useUnitPreferences().weight.
- 1286: NumberEntryBar.tsx sanitise rounds a decimal in whole-number mode, so 12.5 gives 13, not 125.
- 1287: the NumberEntryBar Done pill uses t('common.done').
- 1288: MuscleChart.tsx formatVolume rounds on whole hundreds, so a half rounds up.
- 1289: the celebration time shows "—" when no minutes can be derived.
- 1291: exportShare.render.test.tsx harness fixed for the react-hooks/globals lint rule.
- 1292: formatVolume(999.6) shows "1.0k".
- 1293: the celebration lb volume converts the exact kg and rounds once. The kg path is still Math.round.
- Parity: backend/internal/goals/derive_app_parity_test.go and src/lib/onboarding/deriveTargetsParity.test.ts agree.
- Key tests: gymLogSheetGuard, sessionRemoveSet, gymSessionLastUnit, numberEntryBarProperties, unitsRounding.properties (all render tests).

LAST CHECKPOINT (1291)
npm run verify passed every stage. tsc 0 errors. Jest 541 suites, 4,776 tests, 10 snapshots. Go -race 50 packages ok. Secrets scan clean, manifest OK. Rounds 1292 and 1293 added 5 tests that the full suite has not run yet.

DECISIONS
- Whole-number mode reads a comma as a thousands separator. Only a point is a decimal.
- A test that imports a React Native component must be named *.render.test.tsx. The node Jest project cannot load React Native.
- Gym session tests keep a local expo-router mock, because the shared mock has no useNavigation.

GOTCHAS
- Never run git; read the branch from .git/HEAD only.
- Node 22 is at ~/.nvm/versions/node/v22.23.5/bin.
- Run Jest with --ci inside a perl alarm, with TZ=Australia/Adelaide. Never -u, never prettier --write.
- Go needs LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable.
- npm run verify includes lint with --max-warnings 0.
- Prove each new test by removing the fix once, then restore it. Delete any backup file.

BLOCKED ON ISA
- An lb label for the value box (gymSession.unitKg).
- Whether a comma in whole-number mode is a decimal.
- Removing settings.privacyDetails.exportSubject.
- Go's "active" activity level, which the app's type lacks.

SPOTTED, NOT FIXED
- The kg celebration volume shows whole kilograms; lb shows one decimal.
- The muscle chart volume is in kg whatever the user's unit.
- restore and useExportShare each build the same busy-and-stale guard.
- formatWeight of a small negative value shows "-0 kg".
- In decimal mode, a pasted "1,234" is read as 1.234.
- A same-frame second Finish tap on a root-opened /gym/session can still open the "already logged" sheet.

NEXT
Record bugs 1292 and 1293 in loop/NOTES_phase4.md, then continue bug-hunt rounds.