LUME HANDOVER: loop/phase4, after round 955

Rules: work only on loop/phase4. Confirm the branch by reading .git/HEAD; run no git commands (the loop commits). Node 22 is at ~/.nvm/versions/node/v22.23.5/bin. Run Jest with --ci, never -u. English (en) only; never touch es or fr. Tests never go under src/app. In zsh, use arrays or xargs for file lists. No simulator or Maestro until row 23. Do not use port 8081.

Rows:
- Row 32 (launch errors) is BUILT, with an owner check pending.
- Row 31 (bug hunt) is PARTIAL. Its exit needs 10 clean hunt rounds. Rounds 943, 952, Goals and 954 found no bug; the loop decides which of them count. Rounds 950 and 955 changed code, so they do not count.
- Nothing is half-built.

Last state:
- tsc: 0 errors.
- Full Jest (round 953): 453 suites and 4,166 tests, all passing.
- Round 955 related tests: 362 suites and 2,840 tests, all passing.

Built this session:
- scan.ts: a malformed fallbackSyncScan answer shows the failed card; isReadyLog is reused for it.
- mutations.ts: isPipelineStart and isFilledText moved here; trackScanStart drops a null or malformed start answer.
- SavedMealsList.tsx and RecipesList.tsx: a latestLoad counter, so only the latest read can change the list or the error state.
- recipeLog.limits.render.test.tsx now mocks savedMeals.list.
- profile/delete-account.tsx: a sendingRef double-tap guard.
- profile/account.tsx: the name is stored only after the server accepts it; a failure shows preferences.food.saveFailed and keeps the typed name.
- entryLimits.ts: overEntryLimit refuses NaN and ±Infinity.
- New tests: entryLimitsProperties.test.ts and render/accountDetails.render.test.tsx.
- OWNER_CHECKS_phase4.md: bug 20 (units are not kept across launches) parked for Isa.

Decisions:
- A malformed AI answer is never retried with a second paid call.
- The client has no saved meal create path, so no limit check was added there.
- A double tap that only sends the same request twice is not counted as a bug.
- No shared number parser, shared hook or account-switch change without Isa's approval.

Gotchas:
- Source-text tests pin exact lines: scanConfidence, phase14Regression and sheetVariant. Grep src/__tests__ before changing a file.
- Held requests must be answered, or Jest waits 15 seconds.
- The parsers are private: NumberEntryBar sanitise, measurements parseDecimal, and num in detail.tsx and custom-food.tsx. Property tests can only reach them through a render, or after Isa approves exporting them.
- fast-check is not installed; use src/__tests__/helpers/seededPick.ts.

Spotted, not fixed:
- A failed device write of notification settings is silent.
- An open quiet hours sheet carries over an account switch (parked).
- The settings.accountDetails.savedOffline key is unused; it must go from en, es and fr together.
- Save on the Account details screen has no double-tap guard.
- Goal then Activity tapped in the same frame starts two saves.
- photoScan.render.test.tsx has an out-of-date scan.ts:318 comment.
- A barcode lookup answered after its screen closes still opens the detail sheet (parked).
- Known parser issues: 70abc reads as 70, 1,234 reads as 1.234, a pasted -5 becomes 0.

Needs Isa:
- Expo SDK 57, the Clerk peers and version pin, the nested react-native-screens copy, and the 35 npm audit findings.
- Server-side per-entry limits.
- Bug 20: unit persistence.
- Server storage for notification settings.
- Exporting the parsers so they can be tested directly.

Next: a method 1 bug hunt round on src/app/profile/privacy.tsx (the AI consent toggle and data export).