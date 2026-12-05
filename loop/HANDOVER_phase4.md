HANDOVER: Lume, branch loop/phase4, rounds 1500 to 1524

STATUS
No row in PHASE4_ROWS.md changed status. The table has 41 rows: 39 BUILT (owner check pending on 20, 23, 26, 27 and 32; row 33 partial) and 2 PARTIAL (23, no Maestro; 31, soak). The summary line now reads "Built or exact: 39 of 41". The last checkpoint (round 1524) was green: tsc 0 errors, Jest 603 suites, 5,148 tests, 10 snapshots. Go race (round 1520): 50 packages ok, 0 races. Several rounds fixed bugs, so the soak clean streak has reset.

BUILT THIS SESSION (Row 31 fixes, each with a test that failed first)
- 1506: the freeze sheet's Done follows midnight via useLocalDay (src/app/gym/freeze.tsx; test render/freezeMidnight).
- 1508 and 1509: Resubscribe uses usePushOnce on Win back and on Subscription (src/app/profile/winback.tsx, subscription.tsx).
- 1512 and 1514: My Workouts and My schedule read again on return and guard their pushes. New shared hook useRevalidateOnReturn in src/lib/nav.ts. Tests: render/gymTemplatesReturn, render/gymScheduleReturn.
- 1515: a failed useApi revalidate keeps the loaded data (src/lib/data/gymSchedule.ts). The gym session screen now uses refetch after a save, so a failed read still hides Finish and stops an unconfirmed second save of the day. Eight session test mocks now return refetch.
- 1523: Gym history names each day at render against useLocalDay (src/app/gym/history.tsx). GymData.sessions is typed StoredGymSession (src/lib/data/hooks.ts).

IN PROGRESS
Nothing open.

DECISIONS
- A double push is treated as a bug; fix it with usePushOnce.
- Background reads fail silently; only a load or refetch shows the error state.
- A read whose failure must block a write uses refetch, not revalidate.
- New strings English only. Tests go in src/__tests__/render for screens.
- The exercise-progress kg label is Decide item 9 (needs a unit in the progress read plus an lb key).

GOTCHAS
- No timeout command on this Mac; use a perl alarm.
- Local jest.mock('expo-router') factories need useFocusEffect if the screen calls it.
- jest.mock factories may only reference mock* variables.
- The loop script rewrites loop/NOTES_phase4.md; don't edit it unless asked.
- Logs go in /tmp/lume-soak/.

SPOTTED, NOT FIXED
- newTodaySession sets the English label 'Today' (src/lib/data/gymStore.ts:90). Other screens may show session.date directly and go stale at midnight; saved labels also don't follow a change of app language.
- "Not now" on Win back uses router.back(), not closeOrFallback.
- TodayCard has no test for its focus revalidate after a failed read.
- exercise-progress.tsx searches the whole library when the name is empty.
- The freeze sheet gives no reason when Done is off because the last workout wasn't yesterday.

NEXT
Grep for session.date readers and fix any that go stale at midnight, then continue the Row 31 soak.