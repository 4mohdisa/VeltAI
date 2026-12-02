LUME HANDOVER: loop/phase4, after round 973

Rules: work only on loop/phase4. Confirm the branch by reading .git/HEAD, and run no git commands (the loop commits). Use Node 22 at ~/.nvm/versions/node/v22.23.5/bin. Run Jest with --ci, never -u. English (en) only; never touch es or fr. Tests never go under src/app. No simulator or Maestro until row 23. Never use port 8081. macOS has no timeout command: use perl -e 'alarm N; exec @ARGV'.

Rows:
- Row 32 (launch errors): BUILT, owner check pending.
- Row 31 (bug hunt): PARTIAL. Its exit needs 10 clean hunt rounds. This session, 957 and 970 were clean. 972 was a closing check, so it doesn't count. Every other round changed code. Nothing is half-built.

Last state: tsc 0 errors. Full Jest at checkpoint 963: 458 suites, 4,252 tests passing. Round 973 related tests: 21 suites, 196 tests passing.

Built this session (each with tests under src/__tests__):
- privacy.tsx: an export answered after an account switch opens no share sheet.
- account.tsx: a save answered after a switch, and the typed name, no longer reach the next account (storeInSession, reset when the session changes).
- scan.ts fallbackSyncScan: an answer over the per-entry limit shows the failed card and the labelScan.amountTooLarge toast.
- ai-consent.tsx, goals.tsx: ref guards against a second tap in the same frame.
- preferences.tsx: a save closes only the sheet it started in.
- NotificationSettingsList.tsx and store.ts: setNotifications returns Promise<boolean>; a change the device refuses is undone, with the saveFailed toast.
- schedule.ts: quiet hours are checked at the minute a reminder actually fires (firing()), and the instant is reused for fireAt.
- Tests only: streakDayBoundary.properties, notificationsRetry, quietHoursDst.

Decisions:
- Same-frame double taps that only repeat a request are not bugs.
- A failed reschedule retries quietly on the next foreground, with no message.
- Shared hooks, shared parsers, shared date helpers and account-switch changes need Isa's OK.
- Reused toasts: preferences.food.saveFailed and labelScan.amountTooLarge.

Gotchas:
- Source-text pins: scanConfidence, phase14Regression, sheetVariant. Grep src/__tests__ before editing.
- With the React Compiler, a key={session} wrapper breaks the profileEmptyStates mock; use the in-render reset (askedAs pattern).
- Answer held requests in tests, or Jest waits 15 s.
- fast-check is not installed; use src/__tests__/helpers/seededPick.ts.
- Node tests get an in-memory expo-notifications (src/__tests__/mocks/expoNotifications.ts).

Needs Isa:
- Shared date helpers: daily.ts dayKey to use wallClock; one UTC addDays module.
- A shared useSendOnce (the ref guard is copied in six files).
- A shared list hook for SavedMealsList and RecipesList.
- Still open from before: Expo SDK 57, the Clerk peers and version pin, npm audit, server-side per-entry limits, unit persistence (bug 20), exporting the parsers.

Spotted, not fixed:
- Preferences: the saving spinner is shared across sheets.
- Without notification permission the day is still marked done, so a permission granted later that day schedules nothing until the next day.
- Notifications plan in UTC when the device zone can't be read.
- isReadyLog doesn't check the type of fibre.
- An open quiet hours sheet carries over an account switch (parked).
- The settings.accountDetails.savedOffline key is unused; it must go from en, es and fr together.

Next: method 1 on src/app/profile/integrations.tsx (the Strava and WHOOP page stays open on an account switch).