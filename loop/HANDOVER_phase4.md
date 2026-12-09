HANDOVER: loop/phase4, rounds 379 to 397

ROWS
No PHASE4_ROWS.md row changed status. Row 31 is still in soak; a bug was found in round 397, so the counter resets. Nothing is in progress. I did not edit PHASE4_ROWS.md or the notes.

BUILT (each with a test that failed on the old code)
- src/app/profile/integrations.tsx: held connections survive a failed re-read; Retry shows loading.
- src/app/dashboard/nutrition.tsx: both Retry notices show a read is running; the week footnote shows shares of the week's grams, summing to 100.
- src/app/profile/subscription.tsx: restore and purchase re-read the server record.
- src/app/profile/feedback.tsx: My feedback stays up after a rating is sent.
- src/app/profile/account.tsx and backend/internal/auth/profile.go: display name capped at 50; skeleton during the first read.
- src/app/profile/privacy.tsx: Try again on the AI consent notice shows checking.
- Six measurement test files no longer press a disabled Continue.

LAST FULL CHECKPOINT (round 392)
tsc 0 errors. Jest 727 suites, 5,947 tests. Go race: 50 packages ok.

HUNTED, CLEAN
gym/exercise-progress.tsx, profile/scan-calibration.tsx (the screen itself), dashboard/plan.tsx.

DECISIONS
- Screen-only fixes; shared hooks unchanged.
- During a retry the notice hides; held data stays; skeleton only when nothing is held.
- Week bar stacking is unchanged: whether carbs includes fibre differs by food source.
- Twice the task named the wrong screen (plan.tsx, privacy.tsx); I fixed the screen the bug was on.

GOTCHAS
- Jest projects are node and render; there is no app project.
- Put --ci straight after the project names, or file paths are taken as project names and the full suite runs.
- hydrationErrorScreens.test.ts needs the literal "loadError ?" in nutrition.tsx.
- Do not press a disabled button through its handler in tests.

FOR ISA
- Approve the scan-calibration backend fix: the same food appears in both lists, and the percentage can pass 100.
- Decide how carbs and fibre are stored.
- Confirm the footnote meaning and the 50 character cap.
- Choose what Macros shows when the first read fails with nothing stored (in OWNER_CHECKS_phase4.md).
- Should sex and target weight join the Continue gate?
- Should a failed consent-date read show anything?

NOT FIXED
- Subscription: Try again has no loading sign when a record is held; a failed store read looks like Not subscribed. Both need a hook change.
- A profile read that lands after a save can restore the old name (shared hook).
- useApi: an older read can land last.
- exercise-progress: skeleton waits on the library read; muscles card vanishes when that read fails.
- feedback.tsx and delete-account.tsx go back without closeOrFallback.
- Worker exit warning in the combined account and privacy run, untraced.

NEXT
Row 31 bug hunt on src/app/profile/preferences.tsx.