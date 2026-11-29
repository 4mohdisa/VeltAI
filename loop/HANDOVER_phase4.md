HANDOVER, loop/phase4, 30 Nov 2026 (after the Row 30 close-out)

ROWS (PHASE4_ROWS.md status column)
36 of 39 BUILT. PARTIAL: 9 (copy), 23 (Maestro, sign in), 31 (soak). This session: 20, 27, 28, 30 set BUILT; 25 closed. Owner check pending: 20, 26, 27. Row 28 is BUILT by time box: Summary snapshots only, no compare script; Isa may disagree.

IN PROGRESS
Nothing half done.

DONE
25: food logs return version (Postgres xmin, no migration); stale PATCH gets 409 and writes nothing; the app keeps the edit on screen, refetches, toasts.
21: food search 429 message on Food tab and New Recipe.
30: ARCHITECTURE, HOSTING_CHECKLIST, DOGFOOD written; KNOWN_ISSUES, OWNER_CHECKS_phase4, README, DECISIONS, CONFIG, AI_COSTS, ROUTE_COVERAGE refreshed.

CHECKS
Full Jest: 377 suites, 2,550 tests pass; docs only since. Last tsc 0. Food Go tests on lume_test_local: 211 pass, 0 skipped. Entitlement route tests pass. Full Go suite and simulator not run.

FILES
src/lib/data/{mutations,foodStore,hooks,mappers,scan}.ts; src/lib/offline/queue.ts; src/lib/food/searchError.ts; backend/internal/food; backend/tests/food/edit_conflict_test.go; src/__tests__/data/foodEditConflict.test.ts; src/__tests__/render/{foodServerMock.ts,foodSearchRateLimit.render.test.tsx}.

DECISIONS
Unversioned PATCH still writes (old apps). Edits to one row are sent one at a time; held edits live in foodStore.heldEdits, cleared on sign-out. 409 toast reuses preferences.food.saveFailed. Docs follow code. Stale DECISIONS lines are marked superseded, not deleted.

GOTCHAS
Shell defaults to Node 24: use ~/.nvm/versions/node/v22.23.5/bin. zsh expands --include globs: run greps in a bash script. Use jest --ci. LUME_TEST_DATABASE_URL is unset; local value points at lume_test_local on 127.0.0.1. scripts/audit-routes.mjs is gitignored and writes ROUTE_COVERAGE.md. Dev builds hide the 429 message.

ISA
Scan model, listed to shut down 1 Dec. Order is in OWNER_CHECKS_phase4.md.

NEXT
Row 31 bug hunt.

NOT FIXED
KNOWN_ISSUES.md has the full list. Main: synced-food edits not queued offline; held edits lost on restart or a failed retry; new rows unversioned until refresh; open edit sheet can overwrite a refetched change; gym and recipes unversioned; failed scans not counted in the AI limit; stale quota comments in scan code; Apple retention webhook unsigned and described wrongly in authz_routes_test.go; appleHealth.ts has a write call (inactive); DECISIONS title says Lumo; LUMO_ in 11 older docs; free tier wording in LANDING_REDESIGN 355 and LEGAL_BRIEF 170.