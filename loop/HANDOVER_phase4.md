HANDOVER, loop/phase4, 30 Nov 2026 (after the scan discard fix)

ROWS
36 of 39 BUILT at session start; no status changed since. PARTIAL: 9 (copy), 23 (Maestro, sign in), 31 (soak). Owner check pending: 20, 26, 27. Row 28 is BUILT by time box.

IN PROGRESS
Nothing half done.

DONE (Row 31)
- Expired session: queued quick add and label scan show the sign in message; Food tab logs queue on a final 401.
- Deleted food PATCH: 404, edit and row dropped.
- Food create and scan confirm versions are stored.
- Confirm replay patches edits; late scan answers ignored.
- Edit sheet saves with the version it was opened with.
- Offline edits and deletes of synced foods are queued.
- Scan foods can be deleted (migration 20261201000002, lume_test_local only).
- Scan discard deletes its server row once.

CHECKS
Last full Jest (round 660): 382 suites, 2,632 tests pass. Since then only related tests. Latest: tsc 0; 9 suites, 181 tests pass. Go race: tests/scan and tests/migrations pass, 0 skipped. Full Go and simulator not run.

FILES
src/lib/data/{mutations,scan,foodStore,hooks}.ts; src/lib/offline/queue.ts; src/lib/auth/sessionExpiredToast.ts; src/__tests__/data/; src/__tests__/render/foodServerMock.ts; backend/internal/{food,scan}; backend/tests/{food,scan}; backend/MIGRATIONS.md.

DECISIONS
- Synced food edits and deletes queue only with no answer; a first 5xx does not (existing test for edits).
- One queued edit per row, keyed by row id.
- Queued deletes are independent: a 5xx does not block the queue.
- deleteServerFood sends each id once.
- Confirm overwrites the row and supersedes earlier edits.
- Migration files have no BEGIN or COMMIT; migrate.sh wraps them.

GOTCHAS
Shell defaults to Node 24: use ~/.nvm/versions/node/v22.23.5/bin. Run greps in a bash script. LUME_TEST_DATABASE_URL is unset: set it to lume_test_local on 127.0.0.1. Migrations are in supabase/migrations. Use a new food id per test where saves are remembered.

ISA
Scan model listed to shut down 1 Dec. Apply 20261201000002 to hosted. Keep or clear unsent saves after an expired session: a failed refresh clears the queue, edits and deletes included. 403 vs 404.

NOT FIXED (by reading unless noted)
- Scan removed before the pipeline answers: row returns on refresh.
- Swiping away a session's failed scan leaves its server row.
- Weekly macros count queued deletes.
- Sign in message shows even if the second refresh succeeds.
- First 5xx edit dropped silently (tested).
- Held conflict edit lost on restart.
- Scan confirm: no version check; 401 not queued.
- Sheet opened on an unversioned row is not pinned.
Rest: KNOWN_ISSUES.md.

NEXT
Scan removed before the pipeline answers.