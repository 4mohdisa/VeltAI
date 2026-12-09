# Phase 4 checkpoints

## Round 454, 10 Dec 2026 (Node 22.23.5, TZ Australia/Adelaide, Go 1.26.11)

- Type check (`npx tsc --noEmit`): pass, 0 errors.
- App Jest (`npx jest --ci --selectProjects node render`): pass, 741 of 741 suites and 6,017 of 6,017 tests; sheetVariant.test.ts passes.
- Backend (`go test -race ./...` with the local lume_test_local database): pass, 50 packages ok, 0 failed, 10 with no test files.

## Round 456, 10 Dec 2026 (Node 22.23.5, TZ Australia/Adelaide, Go 1.26.11)

Full checkpoint after the Row 39 Goals change (weigh-in history sharing one read through useWeightProgress). Result: clean, no code or test changed.

- Type check (`npx tsc --noEmit`): pass, 0 errors.
- App Jest (`npx jest --ci`): pass, 742 of 742 suites and 6,023 of 6,023 tests, 0 failed.
- Backend (`go test -race -count=1 ./...` with the local lume_test_local database): pass, 50 packages ok, 0 failed, 10 with no test files. A first run without `-count=1` returned all 50 packages from the test cache, so it was run again uncached.

- Rounds 457 and 458, 10 Dec 2026 (not full checkpoints): round 457, a failed re-read keeps the held weigh-in rows (useWeightProgress), tsc 0 errors, render project 525 of 525 suites and 3,067 of 3,067 tests; round 458, useWeighIns deleted (no screen or component imported it) and the test Probe lint errors fixed, eslint 0 errors, tsc 0 errors, 3 of 3 render suites and 46 of 46 tests. `--selectProjects render --ci <paths>` ran only the named files; with the paths directly after `--selectProjects render` the whole project ran.
