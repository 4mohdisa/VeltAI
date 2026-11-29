HANDOVER, loop/phase4, 30 Nov 2026 (after round 603)

ROWS
From the last handover, not rechecked; PHASE4_ROWS.md not opened this session.
BUILT: 1-5, 2.2, 2b-2d, 6, 7, 8, 10-12b, 13, 14, 14a, 14b, 15-19, 21, 22, 24, 25, 26, 29. PARTIAL: 6b, 9, 20, 27, 31. DIFFERENT: 23, 28, 30.
This session: row 31 only; no row status changed.

DONE (row 31)
/gym/session: logged day asks first (sheet, Save anyway); empty Finish refused; ticks clear if the screen stays open; workout_logged once per save. Direct open re-reads status (hydrateGym) at Finish; failed read saves nothing.
Gym data: second save gets its own row; logged flag expires at midnight; refresh keeps unsynced rows; today matched by `day`, not label.
Summary: food and gym load, fail and retry separately.

IN PROGRESS
Nothing half done.

CHECKS
Round 602: tsc 0; full Jest 370 suites, 2,443 tests, 10 snapshots. Round 603: tsc 0, 6 suites, 36 tests; full Jest not run since. Go with race, round 591: 49 packages ok. Simulator not run.

FILES
src/app/gym/session.tsx; src/app/(tabs)/index.tsx; src/lib/data/{gymStore,mutations,hooks,mappers}.ts; src/__tests__/render/{gymSession*,summary*}; src/__tests__/data/{sessionRowIdReuse,gymLoggedTodayMidnight,hydrateGymUnsynced}.test.ts; localeParity.test.ts; DECISIONS.md.

DECISIONS
Confirm, not block (Isa, 583): finished exercises aren't discarded. Round 603 said not to save a second; Save anyway kept.
currentStreak reads the flag; countToday counts once. Queued creates match by body object.
English only this phase: en-only keys go in localeParity's ENGLISH_ONLY list; CLAUDE.md still says en, es, fr.

GOTCHAS
nvm use 22. No git. Never jest -u; --ci. No Prettier --write. Protected: mock/data.ts, useApiHarness.ts.
Go used the passwordless lume_test_local URL in backend/MIGRATIONS.md:70; backend/.env points at lume.
Finish is async: tests must settle. LoadFailedNotice hides Try again without a handler.

ISA
Keep Save anyway? Offline direct-open Finish can't save. CLAUDE.md language rule.
Older: Maestro and sign in, notification settings storage, recording consent, web legal/faq free tier, prices, hosting renames, Gemini 404.

NEXT
Rebuild queued gym rows after restart (hydrateGym).

NOT FIXED
Refused workout keeps row and flag until refresh; already_checked_in stale at midnight; open screens don't redraw; stale "Today" labels in gym history; streak adds one after a missed day until refresh; act warnings (summaryGymStatus.loading:139); intermittent worker exit. Earlier handover's unfixed list otherwise stands, unrechecked.