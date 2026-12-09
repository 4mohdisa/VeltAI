HANDOVER: loop/phase4, rounds 398 to 415 (row 31 soak)

ROWS
No PHASE4_ROWS.md row changed status, and I did not edit that file or the notes. Row 31 is still in soak. The last fix was round 412 (Leaving). Since then the Win back and This week hunts were clean, so the zero-bug count is 2. Nothing is in progress.

BUILT (each with a render test that failed on the old code)
- src/app/profile/preferences.tsx: a failed first read shows "—", not "Not set". During Try again the notice hides and held values stay. While a save runs, the diet chips are disabled, the sheet can't close and cuisine taps are ignored.
- src/app/profile/index.tsx: the streak notice hides during Try again.
- src/app/profile/delete-account.tsx: Cancel uses closeOrFallback('/profile').
- src/app/profile/feedback.tsx: after a send, it uses closeOrFallback('/profile').
- src/app/profile/goals.tsx: a goalsSettled flag keeps the held targets card on screen during Try again.
- src/app/profile/leaving.tsx: Keep my plan uses closeOrFallback('/profile').

HUNTED CLEAN: support.tsx, about.tsx, winback.tsx, dashboard/week.tsx.

LAST FULL CHECKPOINT (round 414)
tsc 0 errors. Jest 732 suites, 5,967 tests, all pass. Go race test: 50 packages ok.

DECISIONS
- Screen-only fixes; shared hooks and components stay unchanged.
- During a retry the notice hides and held data stays; the skeleton shows only when nothing is held. Profile and Goals use a "settled" flag for this.
- Back actions inside a screen use closeOrFallback('/profile'). The shared header back already falls back.
- An unknown value with nothing held shows "—", which no screen has used for a missing value until now.

GOTCHAS
- The render setup mocks router (back, replace, canGoBack). To test "nothing behind", use jest.spyOn(router, 'canGoBack') and restore it; replaceProperty fails on a function.
- A 500 is retried by the API client, so failing reads in tests use 400.
- hydrationErrorScreens.test.ts needs the literal "gymError ?", so write "!gymLoading && gymError ?".
- hydrateGym calls the streak only after loadQueue, so settle once before rejecting it.
- goals.states runs en, es and fr blocks; a new test must set English itself.
- Pass test paths through xargs -0. zsh aborts on unmatched globs.
- Do not use sed with && in the replacement; & means the matched text.

NOT FIXED
- Preferences: cuisine cards don't look disabled during a save; OptionCard has no disabled prop.
- Goals: weight progress swaps logged weights for a skeleton during its Try again. Reset to recommended says "done" even when nothing changed.
- Leaving: the reason chips can be changed while a send runs.
- Win back: a plan not yet read bounces the user to Subscription.
- Support: the feedback box has no length limit.
- Profile: the Apple Health switch can be flipped again during its permission request. Restore Purchases has no busy state.
- Delete account: the failure toast names a cause ("Check your connection") the app doesn't know.
- Week: breakdown rows show amounts without a unit.

FOR ISA
Confirm "—" for unknown values, the Delete account toast wording and the week row units.

NEXT
Hunt src/app/dashboard/training.tsx.