HANDOVER: Lume, branch loop/phase4, Row 31 (soak and bug hunt)

Status: Row 31 is still open. This session ran only Row 31 rounds 1046 to 1067 and finished no other row. I didn't read PHASE4_ROWS.md, so check the row statuses there. Last full checkpoint (round 1063) was all green: tsc 0 errors; Jest 493 suites, 4,460 tests; Go 49 packages ok, no data races; TestPG 101 tests (2,036 with subtests), 0 skipped; npm run verify passed every gate. Nothing is in progress.

Fixes this session, each with a test that fails without it:
- gym/new-template.tsx: the keyed body receives session. The save's success and failure paths both return early when queueSession() !== session. Tests: newTemplateAccountSwitch and newTemplateCreateAccountSwitch.render.test.tsx, which cover both the toast showing for the same account and staying hidden after a switch. This item is done; the loop has queued it three times (1046, 1051, 1061).
- food/detail.tsx: one-time refs savedToDishes ("Save to my dishes") and dishChangesSaved (saved-dish "Save changes"). Tests: foodDetailSaveToDishes, savedDishSaveDoubleTap.
- profile/support.tsx: an opening ref inside openMail covers both mail actions and clears when the mail app answers. Test: supportMailDoubleTap.
- profile/index.tsx and profile/privacy.tsx: an exportOpen ref replaces the old state-only guard. Tests: exportDoubleTap, privacyExportDoubleTap.
- profileEmptyStates.render.test.tsx: the useUserProfile mock now reads through useSyncExternalStore instead of tree.update.

Decisions and why:
- Local refs, not useSendOnce, because shared helpers need Isa's OK.
- A ref stays set when the save is local and the sheet closes; it clears on settle when the screen stays open (mail, export).
- I didn't add tests that would only repeat an existing one. Missing cases went into the existing file.

Keyed-body audit: gym, profile, food and dashboard render tests are clean. The only near match, scanConfirmExpired, is a root-level tree.update, which really re-renders.

Waiting on Isa:
1. Nutrition "Meals today" versus ring day (dashboard/nutrition.tsx:73).
2. mutations.ts:567: a 400 or 403 edit shows no message.
3. No Prettier config in the repo, so its default style fails on every file.
4. Round instructions expect 20 TestPG tests; 101 run.

Problems spotted, not fixed:
- Privacy: B's Export tap is ignored while A's export is still open after a direct switch.
- new-template create path: no test for a successful save after a switch.
- food/detail draft() rounds grams and calories to whole numbers.
- Unicode-digit input shows NaN; the maximum value in lb or kJ shows ∞.
- custom-food reads "1,234" as 1.234 (on Isa's list).
- Dev builds show seed meals after a store reset.

Gotchas:
- React Compiler: a mock changed and then tree.update won't re-render a keyed body. Subscribe the mock through useSyncExternalStore, or use the real queue (setQueueAccount).
- React Native's preset already makes Linking.openURL a jest.fn: call mockClear before counting.
- Don't await a press while its request is held.
- zsh doesn't split $VAR into separate paths.
- Node 22 at ~/.nvm/versions/node/v22.23.5/bin; perl alarm for timeouts; Jest --ci, never -u.
- LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable
- Never port 8081, es or fr files, or git commands. The loop's notes in loop/ show as modified; leave them alone.

Next: a test for the successful create-path save after a direct switch, reusing heldSaveByA.