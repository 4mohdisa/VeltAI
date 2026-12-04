HANDOVER: Lume, branch loop/phase4, Row 31 (soak and bug hunt), rounds 1294 to 1311

STATUS
No PHASE4_ROWS.md row was newly built. Every row is BUILT, none EXACT. Row 31 stays PARTIAL. Nothing is in progress. Last full Jest run (1304): 547 suites, 4,813 tests, 10 snapshots, all passed, tsc 0 errors. Last full verify (1301): every stage green. Tests added after 1304 (1305, 1310) have not run in a full suite. loop/NOTES_phase4.md is written by the loop script; check which rounds it has recorded.

BUILT
- 1294 to 1297: no formatter shows "-0". formatWeight, formatMass, formatEnergy, formatVolume and formatHeight (cm) use `|| 0` in src/lib/units.ts; formatNumber does the same in src/lib/formatting.ts. spokenEnergy goes through formatNumber.
- 1299: backend ComputeMuscleVolume (backend/internal/gym/schedule.go) now sums in kg. The query in schedule_pg.go reads ge.weight_unit; lb rows use kgPerLb = 0.45359237.
- 1300: src/app/gym/muscles.tsx converts that kg total with kgToDisplay and useUnitPreferences().weight.
- 1303 and 1305: src/app/gym/session.tsx has one helper, unitOf(values, weightUnit). It gives the unit saved with a new set and the unit shown in the plan summary.
- 1308: the en summary has a space: "@ {{weight}} {{unit}}".
- 1310: src/__tests__/unitsSigned.properties.test.ts holds seeded properties for signed values. They all pass.
- 1307 and 1311: read-only rounds; no bug found.

DECISIONS
- Tests go in src/__tests__ or src/__tests__/render, never src/app, because every file under src/app becomes an expo-router route.
- In the summary, plan units win; when saving, the last session wins over the plan.
- Bodyweight reps in muscle volume stay as weight 1, because the volumeNote copy promises it in en, es and fr.

BLOCKED ON ISA
- The lb label for the gym value box (gymSession.unitKg always says kg). Since 1303, lb users see "kg" beside a weight saved as lb.
- es and fr plannedSetsWeight still have no space before the unit.
- Bodyweight reps on /gym/muscles: (a) keep them but stop the lb conversion, or (b) count 0 and rewrite the copy.
- Plus the earlier open questions: removing settings.privacyDetails.exportSubject, a comma in whole-number mode, and Go's "active" activity level.

SPOTTED, NOT FIXED
- Literals 0.453592 and 2.54 (in hooks.ts and five places in the backend) are parked.
- The app's HeightUnit says 'ftin' where the server's onboarding unit says 'in'.
- weight_unit has no check constraint.
- Stored muscle totals stay mixed until the server rebuilds them.
- The kg celebration volume shows whole kilograms; lb shows one decimal.
- A pasted "1,234" in decimal mode reads as 1.234.
- A same-frame second Finish tap can still open the "already logged" sheet.
- restore and useExportShare each build the same busy-and-stale guard.
- 76 suites print console output.

GOTCHAS
- Never run git; read the branch from .git/HEAD only.
- Node 22 is at ~/.nvm/versions/node/v22.23.5/bin.
- Run Jest with --ci inside a perl alarm, with TZ=Australia/Adelaide. Never -u, never prettier --write.
- Go needs LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable.
- zsh doesn't split $vars; pipe file lists into while read.
- Prove each new test by removing its fix, then delete the backup.
- About 60 old /tmp/*.bak files aren't ours; leave them.

NEXT
Add unit-path cases (lb, in, null unit, null value) to src/__tests__/data/bodyFromOnboarding.test.ts, then continue bug-hunt rounds.