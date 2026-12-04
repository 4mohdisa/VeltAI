HANDOVER: Lume, branch loop/phase4, Row 31 (soak and bug hunt), rounds 1330 to 1347

STATUS
No PHASE4_ROWS.md row was newly built. Every row is BUILT, none EXACT; Row 31 stays PARTIAL. Nothing is in progress.
- Last full checkpoint (1338): tsc 0, Jest 550 suites / 4,866 tests / 10 snapshots, Go -race 50 packages ok, lint 0.
- Tests added since then have only run in their own packages.

BUILT
- 1330: removed onceForPaywall from src/app/profile/subscription.tsx; See plans uses the shared onePaywallAtATime. The queue lines naming it are gone from loop/HANDOVER_phase4.md.
- 1334: src/app/food/barcode-scan.tsx no longer opens the detail sheet when a lookup answers after the scanner closed (mounted ref). Test in src/__tests__/render/barcodeScan.render.test.tsx.
- 1343: onboarding refuses unknown height_unit and weight_unit (unitIs in backend/internal/goals/goals.go). Migration supabase/migrations/20261205000001_body_unit_checks.sql.
- 1344: gym exercise and template routes refuse unknown units (validWeightUnit in backend/internal/gym/gym.go, used in schedule.go). Migration 20261205000002_gym_unit_checks.sql. Tests in backend/tests/gym/gym_unit_audit_test.go and backend/tests/gym_schedule/template_unit_audit_test.go.
- 1346 and 1347: LB_TO_KG and INCH_TO_CM live in src/lib/units.ts, used by hooks.ts and src/app/onboarding/measurements.tsx. The Go equivalents, LbToKg and InchToCm, live in backend/internal/energy/energy.go.

DECISIONS
- Go constants live in energy: gym already imports it, and goals can import it without a cycle.
- kgPerLb (0.45359237) in backend/internal/gym/schedule.go is left alone on purpose: changing it would shift stored muscle totals.
- Empty-string units are refused on the gym routes, which store "" as-is and would hit the DB check. Onboarding allows "", because it stores "" as NULL.
- No test was added for the active flag in src/app/food/detail.tsx (lines 122 to 130). React 19 drops state updates on a closed screen, so no test can fail without the flag.

BLOCKED ON ISA
- Apply both unit migrations to hosted Supabase after running the check query in OWNER_CHECKS_phase4.md section 6. A row with any other value makes the file roll back.
- gymSession.unitKg always says kg.
- es and fr plannedSetsWeight lack a space before the unit.
- Bodyweight reps in muscle volume.
- Confirm the paste readings and how guards clear.

SPOTTED, NOT FIXED
- units.ts has LB_PER_KG 2.2046226218 (display) and LB_TO_KG 0.453592 (stored rows). They are not exact reciprocals.
- 76 suites print console output.
- loop/HANDOVER_phase4.md has no NEXT section.
- planned_weight_unit is on template_exercises, not gym_exercises.

GOTCHAS
- Never run git; read .git/HEAD. Node 22 is at ~/.nvm/versions/node/v22.23.5/bin.
- Jest: --ci inside a perl alarm, TZ=Australia/Adelaide, never -u, never prettier --write.
- zsh does not split $VAR; use ${=VAR} to pass a list of Jest files.
- Go: LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable, and use -count=1 (cached results look green).
- lume_test_local has no migrations applied; the migration tests use scratch databases.
- Prove each new test by removing its fix, then delete the backup.

NEXT
A full checkpoint: tsc, full Jest, Go -race ./... and lint.