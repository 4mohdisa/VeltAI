LUME HANDOVER: loop/phase4, after round 1023 (row 9 closing check)

Rules: work only on loop/phase4. Confirm the branch by reading .git/HEAD, and run no git commands. Use Node 22 at ~/.nvm/versions/node/v22.23.5/bin. Run Jest with --ci, never -u. English only: never touch es or fr. Tests go under src/__tests__, never under src/app. Never use port 8081. For timeouts use perl -e 'alarm N; exec @ARGV'. Edit NOTES_phase4.md or PHASE4_ROWS.md only when asked.

Rows: row 9 (cancel and retention) is now BUILT. Row 31 (bug hunt) is still PARTIAL; rounds 1010 to 1020 found no code bug, which makes 10 if Isa counts 1020 as clean. Row 23 step 1 is written but not run. Row 32 is BUILT, owner check pending.

Last checkpoint (1021): tsc 0 errors, Jest 478 suites and 4,377 tests, go test -race 49 packages ok, 2,036 TestPG run on lume_test_local. Since then: a Maestro guard test (40) and a leaving double-tap test (2).

Built this session:
- src/app/profile/leaving.tsx: Send reason posted twice on a same-frame double tap. Fixed with sendingRef; pinned in src/__tests__/render/leaving.retention.render.test.tsx.
- Ten Row 23 flows in .maestro/, plus shared/sign_in.yaml and shared/email_code.yaml. src/__tests__/maestro/maestroFlows.test.ts checks the ten exist and that every .maestro yaml uses only local hosts and example.test emails.
- row27_soak.yaml now taps "Email" (the input's accessibility label). OWNER_CHECKS_phase4.md has one "Maestro install" entry.
- Session-switch tests: energyAccountSwitch.render, gymSchedule.revalidate, data/savePlanSessionSwitch, data/saveFoodPreferencesSessionSwitch, data/editFoodItemSessionSwitch (success and 409), data/deleteFoodItemSwitch.

Decisions:
- Extend the existing test file that has the harness rather than copy it into a new one.
- Same-frame double taps get local refs, not useSendOnce.
- After a direct account switch, a retryable failed write is dropped (keepWrite and mayQueue in src/lib/offline/queue.ts). This is the queue's documented design; it was pinned, not changed.

Gotchas:
- Sign-in is an email code, not a password. Flows type E2E_PASSWORD as the code, which works only with a Clerk development +clerk_test address. row27_soak's header still says E2E_PASSWORD is unused.
- Late-answer guards are often layered: removing one guard rarely makes a test fail.
- Answer every held request, or Jest waits 15 s.

Needs Isa:
- Install Maestro and set a +clerk_test E2E_EMAIL.
- delete_account.yaml needs a throwaway account. new_user_first_meal and paywall_storekit need accounts that never finished onboarding.
- Should A's dropped writes (delete, edit, unsave) be kept for A?
- Leaving copy and usage sentence.
- Older questions: useSendOnce, storeInSession refactor, macro split, goals.source, typed-number parsing, Expo SDK 57, npm audit, es and fr text, energy error versus empty state.

Spotted, not fixed:
- The hard-coded "you@example.com" placeholder in src/app/onboarding/signup.tsx isn't translated.
- swapSavedId copies the whole savedFoods list even when nothing matches.
- Six notification tests sit under src/lib/notifications.
- There are two separate useApi hooks (gymSchedule.ts and energy.ts).
- Notes are not updated for rounds 1003 to 1023.

Next: once Maestro is installed, run .maestro/log_meal.yaml on the iPhone 17 Pro (iOS 26.5) simulator and fix any selector that doesn't match. Then add a leaving flow for row 9.