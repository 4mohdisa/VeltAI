LUME HANDOVER: loop/phase4, after round 939

Rules: work only on loop/phase4. Confirm by reading .git/HEAD; run no git commands (the loop commits). Node 22 at ~/.nvm/versions/node/v22.23.5/bin. Jest with --ci, never -u. English (en) only; never touch es or fr. Tests never go under src/app. In zsh, use xargs or arrays for file lists. No simulator or Maestro until row 23. Do not use port 8081.

Rows:
- Row 32 (launch errors) is BUILT since round 929, with an owner check pending. Isa's launch blockers are listed in OWNER_CHECKS_phase4.md under "Launch blockers (row 32)".
- Row 31 (bug hunt) is still PARTIAL. Its exit needs 10 clean hunt rounds; the count is 0 of 10.
- Nothing is half-built.

Last state:
- tsc: 0 errors.
- Full Jest (938): 452 suites, 1 failure. That failure (sheetVariant.test.ts) was fixed in 939; both affected files now pass. The full suite has not been re-run since.
- expo-doctor (929): 19 of 22 checks pass; the 3 failures are all Isa's.

Built this session:
- Row 32 config and dependency work:
  - app.config.js now builds on the config Expo passes in.
  - newArchEnabled removed from app.json.
  - expo-constants added as a direct dependency.
  - 11 patch versions updated.
  - @types/jest set to 29.5.14 and react-native-screens to ~4.26.0.
  - Results recorded in LAUNCH_ERRORS.md.
- Per-entry limit checks:
  - Food detail sheet (src/app/food/detail.tsx, the save function).
  - Saved meals log (src/components/food/SavedMealsList.tsx), checked per item.
- SavedMealsList and RecipesList re-read the logged day afterwards (hydrateFoodLog).
- Photo capture (src/app/food/photo-capture.tsx): a sending ref guards the shutter and "Use photo" against double taps.
- src/lib/data/scan.ts answer checks:
  - Barcode answer: isBarcodeAnswer.
  - Pipeline start answer: isPipelineStart, fails at once without polling.
  - "Ready" poll answer: isReadyLog.
  - All three reuse withFields and isText from src/lib/data/gymShapes.ts.
- Tests: src/__tests__/scanSeam.test.ts and src/__tests__/render/*.

Decisions:
- Saved meals are checked per item, because the server writes one food_log row per item.
- A malformed answer becomes the existing failed state (the failed card or the barcode Retry), never the one-step fallback scan, which is a second paid AI call.
- No shared number parser or shared hooks without Isa's approval.

Next:
- Round 940: add a shape check for the fallbackSyncScan answer in src/lib/data/scan.ts. A malformed answer is currently saved to the server as is.
- Re-run the full suite soon.

Gotchas:
- Source-text tests such as sheetVariant.test.ts pin exact lines. Grep src/__tests__ for any file you change.
- The food store seeds demo meals in tests.
- Held requests must be answered, or Jest waits 15 seconds.

Spotted, not fixed:
- trackScanStart (src/lib/data/mutations.ts) throws on a null start answer.
- Barcode scan: a lookup answered after the screen is torn down still opens the detail sheet (parked).
- The focus load and the after-log load in SavedMealsList and RecipesList can finish out of order.
- Creating a saved meal does not check its items against the per-entry limit.
- recipeLog.limits.render.test.tsx does not mock savedMeals.list.
- 70abc reads as 70 in onboarding.
- A pasted -5 macro silently becomes 0.
- The NumberEntryBar "Done" label is hard-coded English.
- Custom food fields have no length limit.

Needs Isa:
- Expo SDK 57 for the Hermes memory regression.
- Clerk peers (expo-auth-session, react-dom), and Clerk 2.19.42 installed against the 2.20.4 pin.
- The nested react-native-screens 4.30.1 copy.
- The 35 npm audit findings.
- Server-side per-entry limits for saved foods, the saved meal log and the recipe log.