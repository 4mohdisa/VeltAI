HANDOVER: loop/phase4, Row 31 soak, rounds 282 to 296

Rows
No status word changed in PHASE4_ROWS.md this session. Row 31 is still in soak, and no new Row 31 log lines were written. Rounds 282 and 283 were clean. Rounds 284 and 286 to 292 found double-push bugs, and round 294 fixed the Privacy AI switch, so the exit counter reset. Rounds 293, 295 and 296 were clean (296 was a full checkpoint). Nothing is in progress.

Built
- Double-tap guard: direct router.push calls now go through pushOnce from usePushOnce (src/lib/nav.ts). Each has a render test that fails on the old code:
  - profile/account.tsx (Delete account row)
  - insights.tsx (both Ask Lume entries share one guard)
  - energy.tsx
  - dashboard/training.tsx
  - dashboard/nutrition.tsx (meal row)
  - gym/streak.tsx (Log a gym session, freezes)
  - profile/goals.tsx (Add your measurements, destination unchanged)
  - gym/session.tsx (exercise progress)
- Tests are in src/__tests__/render/*DoubleTap*.render.test.tsx.
- 16 gym session test files got `useFocusEffect: () => undefined` in their local expo-router mocks, because usePushOnce calls it.
- src/app/profile/privacy.tsx:
  - The AI row is disabled with "Checking…" while consent loads.
  - A failed read shows LoadFailedNotice with Retry.
  - One readConsent useCallback serves both useFocusEffect and Retry.
  - New en-only keys settings.privacyDetails.aiChecking and aiLoadFailed, both added to ENGLISH_ONLY in localeParity.test.ts.
  - Test: privacyAiSwitch.render.test.tsx.

Last checkpoint (round 296)
tsc 0 errors, Jest 686 suites and 5,834 tests passing, lint 0 errors and 0 warnings.

Decisions
- On a failed consent read the AI switch stays on and enabled, so withdraw stays reachable. This keeps the earlier deliberate fallback. Isa to confirm.
- Scan accuracy check: the "Ask me for feedback" switch only covers feature chips (store.ts:71), so this is treated as a product question, not a bug.
- quick-add.tsx and gym/session.tsx:472 keep their canGoBack stay-open branch on purpose.

Waiting on Isa
- Privacy AI switch behaviour on a failed read.
- feedback.tsx:82, leaving.tsx:120 and delete-account.tsx:101 go back directly.
- Should Add your measurements keep opening onboarding?
- Scan accuracy check versus the switch.
- Meals today on Macros (test.failing).
- Earlier: unread queue amend, discard and rebase; the first-try kill gap; decision 9b; the Meal history back pill falling back to Home.

Gotchas
- Use Node 22 (nvm use 22) and TZ=Australia/Adelaide. Run Jest with --ci and pass file lists through xargs.
- BSD sed has no \b; use perl.
- jest.mock factories may only reference mock-prefixed variables.
- Many tests mock expo-router locally, so a new hook must be added to every copy.

Spotted, not fixed
- The queue storage key is typed out in 8 test files.
- isSessionExpired is exported but unused outside queue.ts.
- privacy.tsx has a double blank line before return.

Next
A read-only bug hunt of the Food tab add and edit flows (Quick add, meal detail sheet, saved meals).