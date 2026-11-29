HANDOVER, loop/phase4, 30 Nov 2026 (after round 558)

ROWS
Built this session: 24, 25.
BUILT: 1-5, 2.2, 2b-2d, 6, 7, 8, 10-12b, 13, 14, 14a, 14b, 15-19, 21, 22, 24, 25, 29. PARTIAL: 6b, 9, 20, 31. DIFFERENT: 23, 26, 27, 28, 30. "Built or exact: 18 of 39" is stale.
Row 25 has no concurrent edits test. 23: flow written, never run.

DONE
24: failure injection tests; fixed double counted foods, logs on the old day after midnight, dropped queued writes.
25: quick add, label scan, scan confirm and food logs use the offline queue with one key; queued foods survive refresh and restart; edits amend the queue; scan dates; Go date and export tests; freeze fix in gym.go.

CHECKS
Round 556: tsc 0; full Jest 360 suites, 2,362 tests. Round 558: changed tests only, green. Full Go not run this session.

IN PROGRESS
Nothing half done. Next: row 26 seed data.

FILES
src/lib/offline/queue.ts; src/lib/data/{mutations,hooks,mappers,foodStore,scan}.ts; src/lib/api.ts; src/__tests__/{failureInjection,queuedFoodVisible,queuedFoodEdit}.test.ts; src/__tests__/render/foodServerMock.ts; .maestro/row23_tabs.yaml; backend/internal/auth/export_test.go; backend/tests/{gym,food}; OWNER_CHECKS_phase4.md.

DECISIONS
queueKey marks a waiting row; pending:true draws the scan skeleton.
Scans keep /api/scan/confirm (server dedupes by session); saveFoodLog would duplicate them.
While queued, the local copy wins.
Go fake clock: testing/synctest.

GOTCHAS
nvm use 22. Never jest -u. Git only if the prompt allows.
Go TestPG: LUME_TEST_DATABASE_URL on localhost:5432/lume_test_local.
backend/.env names a missing role (lume). Port 8080 server dates from 19 Nov, on Colima 55432 (round 536). Metro was not running.

BLOCKED ON ISA
Install Maestro; simulator sign in or +clerk_test address; Gemini scan model 404 (launch risk); return idempotency key from GET /api/food/logs; confirm ignores key and echoes sent values; Settings rating throttle.

NOT FIXED
Conflict PATCH failure loses edit; synced edits not queued; deleting a queued confirmed scan leaves the review card; direct scan saves after row removed; past day pipeline scan sends today, no meal; label scan local row lacks fibre, ml as grams; in-flight POST lands after delete; final 401 new log not queued; queue.ts English only; used through midnight, quick add, label scan, saved meals and recipes log the old day; ai.go:401 yesterday, probable same fault as freeze, untested; food name length uncapped; seed guard accepts any localhost port. Row 11 is BUILT but its notes list open work.