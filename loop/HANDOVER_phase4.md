HANDOVER: Lume, branch loop/phase4, Row 31 (soak and bug hunt), rounds 1395 to 1415

STATUS
No PHASE4_ROWS.md row is newly built. Every row is still BUILT, none EXACT. Row 31 stays PARTIAL. Nothing is in progress.
Checkpoint 1415 (in loop/CHECKPOINT_phase4.md): tsc 0 errors; Jest 576 suites, 4,949 tests, 10 snapshots, all passing; Go -race 50 packages ok; ESLint 0 findings.

BUILT
- 1395: one shared sendDelete in src/lib/data/mutations.ts; a 404 counts as already deleted.
- 1396 to 1398: the Go server checks saved-food serving_size (max 20000, min 0), and its error names serving_size. ValidateItemValues takes a field-name argument.
- 1399: the app refuses negative entry values. backend/tests/fixtures/entry_limits.json is read by a Go test and a Jest test.
- 1403: entryLimitMessage in src/lib/food/entryLimits.ts. A negative value shows labelScan.amountNegative, English only and on the localeParity English-only list.
- 1404: new-recipe.tsx refuses ingredient grams over the entry limit.
- 1407 and 1408: src/lib/data/useCreateOnce.ts. A retry after a timeout no longer creates a second recipe or workout template.
- 1415: the go-back-or-fallback copies now call closeOrFallback in src/lib/nav.ts. Covered by navBackFallback.render.test.tsx.

DECISIONS
- No Idempotency-Key header without Isa's approval. useCreateOnce matches by name against rows that existed before the first try, so it is app only.
- Refactors and gate checkpoints do not count toward Row 31.
- Round 1409 was reverted: queueing recipe and saved-meal logs would rewrite about 20 tests that assert today's behaviour.

BLOCKED ON ISA
- How recipe and saved-meal logs stop double-logging after a timeout. Options: 1) queue the log and skip the replay if that day's rows show it already landed; 2) no queue, the next tap checks that day's rows first; 3) Idempotency-Key on the server.
- Idempotency-Key on POST /api/recipes and POST /api/gym/templates.
- Server limit for recipe and saved-meal logs (backend/internal/recipes writes food_logs unchecked).
- es and fr text for labelScan.amountNegative.
- Backend deploy, and the hosted migrations in OWNER_CHECKS_phase4.md section 6.

SPOTTED, NOT FIXED
- addExerciseToTemplate is never queued, so tapping again after a failure can add the exercise twice.
- useCreateOnce misses a rename made between a timeout and the retry.
- A value that is not a number still shows the "too large" message.
- The Row 31 log in PHASE4_ROWS.md is missing rounds 1278 to 1403 (recommended next task).
- closeOrFallback's router parameter is always the global router; only its unit test passes a fake.

GOTCHAS
- Never run git; read .git/HEAD.
- Node 22: ~/.nvm/versions/node/v22.23.5/bin.
- Jest: --ci inside a perl alarm, TZ=Australia/Adelaide, never -u, never prettier --write.
- Go: LUME_TEST_DATABASE_URL='postgres://localhost:5432/lume_test_local?sslmode=disable', -race -count=1.
- Tests go in src/__tests__; a test that imports React Native must be named *.render.test.tsx.
- jest.mock factories may only reference variables named mock*.
- Mocks of api.recipes or api.gym need list or getTemplates, because useCreateOnce reads the list first.
- A new backend route must be added to tests/authz_routes_test.go.
- Prove each test by removing its fix, then restore the file and check its checksum.