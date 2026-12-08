HANDOVER: loop/phase4, rounds 234 to 251 (Row 14a feedback, Row 31 soak)

Rows
- Row 14a went from PARTIAL to BUILT in round 251, after all final gates passed. Its notes still list two open items: the HealthKit chip, which waits on Row 11 screens, and a device check of both chip steps.
- Row 31 (soak) is still in progress.
- Rows 11 and 41 are unchanged.

Built
- Clock set backwards: clampToNow in throttle.ts moves future prompt times to now. It runs in every throttle check, in recordLaunch, in the Settings rating form, and in the chip's save and release.
- Launch race: a feedback setting changed while hydrateFeedbackSettings is reading is no longer overwritten (store.ts, per-setting edit counts).
- Chip: thumbs down opens "What went wrong?" (reason chips and an optional note). Thumbs up opens "What do you like?" (note only). Each step has Send and Skip. The chip now clears an open step when it sends, which fixes a reopen bug.
- Backend: feature_rating accepts only the app's 13 feature keys. A Go test reads features.ts to check the app's keys are accepted. New tests cover the 401, the per-user 429 and the error shape.
- Deletion and export tests now seed a rating with a note. PRIVACY_DATA.md now covers ratings and notes.

Key files
- src/components/feedback/FeatureFeedbackChip.tsx (FollowUpStep, DOWN_REASONS)
- src/components/feedback/FeatureFeedbackHost.tsx (onRate forwards the note)
- src/lib/feedback/throttle.ts, src/lib/feedback/promptStore.ts
- src/lib/settings/store.ts
- backend/internal/feedback/validate.go and feedback_test.go
- backend/internal/auth/profile_delete_test.go and export_test.go
- src/lib/i18n/locales/en.json (feedback.chip)

Decisions and why
- The note holds the chosen reasons as English words, then the typed text, because the payload has no reason field.
- An open step ignores the duringAction signal, because the host treats an open keyboard as an action.
- In round 245, test edits went beyond one added line, with no assertion changed. The double-tap test now taps Skip twice.
- The daily limit stays a rolling 24 hours, not a calendar day.

Waiting on Isa
- Accept the round 245 test edits.
- Approve the reason and "What do you like?" wording.
- Confirm paywall and trial stay on the server allowlist.
- Decide how long feedback is kept.

Last checkpoint (round 251)
- tsc 0 errors.
- Jest 666 suites and 5,767 tests, all passing.
- Lint 0 findings.
- Go race: 50 packages ok, 10 with no test files.

Gotchas
- Use Node 22 and TZ=Australia/Adelaide.
- In zsh, pass file lists to Jest through xargs.
- Never use pgrep -fl.
- Go tests need LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable.
- The host test is src/__tests__/featureFeedbackHost.render.test.tsx, not under render/.
- The loop script edits the loop/ files.
- The simulator can't sign in (no Clerk key).

Not fixed
- Nobody has checked on a device whether the keyboard covers either step's note box.
- A setting change saved during the launch read can lose to that read, so the next launch may load the older value.
- The database allows any feature name.
- The feature_rated row in PRIVACY_DATA.md doesn't list paywall and trial.
- A day with only failed scans shows 0 kcal on the calories card.
- Carbs are floored at 0.
- Strava and WHOOP imports don't count toward the streak.