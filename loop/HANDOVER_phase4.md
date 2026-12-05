HANDOVER: Lume, branch loop/phase4, rounds 1526 to 1542

STATUS
No row in PHASE4_ROWS.md changed status. 39 of 41 rows are BUILT; 23 (no Maestro) and 31 (soak) are PARTIAL. Last checkpoint (round 1538) was green: tsc 0 errors, Jest 610 suites, 5,159 tests, 10 snapshots. Go race (round 1540): 50 packages ok (33 from cache), 0 races. Rounds 1537 and 1542 fixed bugs, so the soak clean streak is 0.

BUILT (Row 31; each fix had a failing test first unless noted)
- 1529: Not now on Win back uses closeOrFallback('/profile/subscription') (src/app/profile/winback.tsx).
- 1531: the freeze sheet's caption says why Done is off; Done is off whenever there is a reason (src/app/gym/freeze.tsx, en key gym.freeze.notYesterday, listed English-only in src/__tests__/localeParity.test.ts).
- 1533: useExercises(null) skips the read; exercise-progress passes null for an empty name (src/lib/data/gymSchedule.ts).
- 1534: TodayCard uses useRevalidateOnReturn, so it reads once on mount (src/components/gym/TodayCard.tsx).
- 1537: runFlush shows "discarded" only for the signed-in user's own dropped writes (src/lib/offline/queue.ts).
- 1542: label scan Capture ignores a reply after the screen closed or the session changed. New shared hook src/lib/useMounted.ts, also used by barcode-scan.tsx. Round 1542 has no line in PHASE4_ROWS.md yet; add one.
- Tests only, no fix needed: 1530 TodayCard focus retry; 1536 freeze account switch.
- Clean rounds: 1526, 1527 and 1541 (stale dates), 1528 (week screen), 1535 (gym account switch).

IN PROGRESS
Nothing open.

DECISIONS
- Stale-date hunts are done; three rounds found nothing. Switch methods.
- An existing test that asserts a bug gets corrected, with its wording updated.
- An English-only key goes in the ENGLISH_ONLY list in localeParity.test.ts.
- Mutation-check a test that passes on its first run: remove the guard from a backup copy, run the test, then restore the file and check it with cmp.

GOTCHAS
- The repo has no Prettier config, so prettier --check flags every file; ignore it.
- The shared expo-router mock's canGoBack returns true; mock it locally to test fallbacks.
- To fire focus more than once, capture the callbacks in a mockFocusCallbacks Set.
- In zsh a $files list is one word; use bash -c.
- Logs go in /tmp/lume-soak/.

SPOTTED, NOT FIXED
- Saved foods' Add has no double-tap guard, so a quick double tap logs twice. Isa to decide; the list stays open by design.
- Photo capture and label scan can open AI consent after the user has left, if they leave during the consent check.
- newTodaySession saves the English 'Today' (gymStore.ts:90). Parked: no screen shows it.
- Win back's back button falls back to the home tab; Not now falls back to Subscription. Isa to decide.

NEXT
Apply the leave-mid-request check to the AI query screen, the insights and morning brief cards, and scan calibration.