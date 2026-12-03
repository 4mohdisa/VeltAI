HANDOVER: Lume, branch loop/phase4, Row 31 (soak and bug hunt), rounds 1068 to 1084

STATUS
Row 31 is still PARTIAL. No other row was finished this session, and nothing is in progress. Last checkpoint (round 1083): tsc 0 errors; Jest 496 of 496 suites, 4,480 of 4,480 tests. Round 1081 also passed Go (49 packages ok, no races), TestPG (101 tests, 2,036 with subtests, 0 skipped) and every npm run verify gate.

FIXES THIS SESSION (each has a test that fails without it)
- profile/privacy.tsx: the export guard is the ref exportOpenFor, which holds the account whose export is open. Test: privacyExportDoubleTap.
- profile/index.tsx: the export checks the account before sharing or showing an error, uses the same scoped guard and resets "Preparing" when the account changes. Before this, A's data could open in B's share sheet. Test: profileExportAccount.render.test.tsx.
- food/detail.tsx: grams keep one decimal place through MACRO_PRECISION; calories stay whole. The decision is in DECISIONS.md. Test: foodDetailLogged.
- onboarding/measurements.tsx: the kg/lb switch keeps the typed digits when the conversion overflows, and heightToCm returns null for a total that isn't finite. Tests: measurements.render.test.tsx, heightBounds.render.test.tsx.
- new-template create path: tests only, success with and without a switch. Test file: newTemplateCreateAccountSwitch.

DECISIONS
- Local fixes only. Shared helpers, such as one export hook, need Isa's OK.
- Out-of-range onboarding drafts are still saved as the user types, by design; Continue refuses them.
- Duplicate tests are not added.

LOOP PROBLEM
The loop keeps queuing "create path: successful save after a direct switch". It has been done since rounds 1070 and 1075. Isa needs to clear it in loop/; this session can't touch that folder.

WAITING ON ISA
- Nutrition "Meals today" versus the ring's day (dashboard/nutrition.tsx:73).
- mutations.ts:567: a 400 or 403 on an edit shows no message.
- The repo has no Prettier config.
- The grams pad is whole numbers only; decimals would be a design change.
- custom-food reads "1,234" as 1.234.

SPOTTED, NOT FIXED
- 5 ft with unreadable inches saves a 152 cm draft. Continue is blocked, so it is never used.
- Dev builds show seed meals after a store reset.
- Jest prints the react-test-renderer deprecation warning hundreds of times.

GOTCHAS
- Only *.render.test.tsx files can render screens. Plain *.test.tsx files run in the node project.
- Export uses Share.share, not Linking.
- The React Compiler won't re-render a keyed body after tree.update. Use the real queue (setQueueAccount) or useSyncExternalStore mocks.
- Never await a press while its request is held, and answer every held request.
- Node 22 is at ~/.nvm/versions/node/v22.23.5/bin.
- Jest: always --ci, never -u. Wrap long runs in perl alarm.
- LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable
- Never run git, use port 8081, or touch es or fr files.

NEXT
Test onboarding age (parseInt) and the Goals macro grams and percent fields for NaN, Infinity and very large values.