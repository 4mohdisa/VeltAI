HANDOVER: loop/phase4, rounds 219 to 233 (Row 31 soak and Row 14a)

Rows
- No row became BUILT this session.
- Row 14a went from BUILT to PARTIAL after the round 232 audit.
- Row 31 (soak) is still in progress.
- Rows 11 and 41 stay BUILT, with owner checks pending.

Built this session
- Food tab: "Add custom food" below the search results now passes the chosen meal. After a custom food is logged, that meal is cleared, so the next add goes to the meal for the time of day.
- Feedback throttle: added boundary tests (day 29, day 31, Adelaide midnight).
- Settings, Help and feedback: an "Ask me for feedback" switch and per-feature "Don't ask about this feature" switches. The per-feature switches are disabled while the main switch is off.
- npm run feedback (scripts/feedback-summary.js): writes FEEDBACK_SUMMARY.md, which is git ignored. It refuses any database not on localhost.

In progress
- Nothing is half-built.
- Row 14a notes still list npm run feedback as a leftover. Update the notes and re-audit the row.

Key files
- src/app/(tabs)/food.tsx, src/app/food/custom-food.tsx
- src/lib/settings/store.ts: askForFeedback, dontAskAgain, setFeatureDontAskAgain, hydrateFeedbackSettings
- src/lib/feedback/throttle.ts (FeedbackPrefs), promptStore.ts, features.ts (isFeatureKey)
- src/components/feedback/FeatureFeedbackChip.tsx
- src/components/display/SettingsList.tsx (new disabled prop)
- src/app/profile/feedback.tsx
- scripts/feedback-summary.js, scripts/require-local-test-db.js (localHostProblem)
- Tests: feedbackThrottle, feedbackPromptStore, feedbackChip, stores, render/feedback, render/feedbackRating, feedbackSummary, foodSearchSlot

Decisions and why
- Both feedback settings live only in the settings store, each under its own secure-store key. They were removed from the saved prompt record, because the chip and the rating form save back stale copies of that record and would overwrite them.
- Sign-out clears both settings.
- Rating from Settings ignores both settings. The task required it, which reverses the earlier rule.
- The summary script calls psql with PG* environment variables, so no new dependency is needed and the URL never appears on a command line.
- New strings are en only and listed in ENGLISH_ONLY.

Parked for Isa
- Are notes in FEEDBACK_SUMMARY.md acceptable?
- Should the chip get "What went wrong?" and "What do you like?" steps?
- es and fr for the feedback strings.
- The Settings wording.
- The Goals decisions from the earlier handover.

Last checkpoint (round 233)
- tsc 0 errors.
- Jest 666 suites and 5,744 tests, all passing.
- Go race (round 232, uncached): 50 packages ok, 10 with no test files.

Gotchas
- Use Node 22 and TZ=Australia/Adelaide.
- In zsh, pass file lists to Jest through xargs.
- Never use pgrep -fl.
- The loop script edits loop/NOTES_phase4.md and loop/DECISIONS_LOG.md.
- The simulator can't sign in (no Clerk key).

Not fixed
- A feedback setting changed right after launch, before the saved values are read, is overwritten by the saved value.
- A day with only failed scans shows 0 kcal on the calories card.
- Carbs are floored at 0.
- Strava and WHOOP imports don't count toward the streak.
- The HealthKit chip waits on Row 11 screens.