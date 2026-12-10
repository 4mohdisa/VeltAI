HANDOVER: loop/phase4, rounds 532 to 546

ROWS
- Built before this session: 20, 36, 39, 41 (owner items pending), 42. No new row was built in this session.
- In progress: the Row 31 soak. All onboarding screens have now been read. The soak has moved on to a sorted file-by-file read of src/app, src/lib and src/components (onboarding, body and __tests__ left out), tracked in loop/SOAK_READ_phase4.md.
- Read so far: (tabs)/_layout, food, gym, index, +native-intent, _layout. Next: src/app/ai-consent.tsx.

FIXES THIS SESSION (each with a test that failed before the fix)
- src/app/onboarding/signup.tsx: the keyboard Send and Go keys no longer submit while a request is in flight. Test: render/signupOtp.
- src/app/onboarding/_layout.tsx: swipe back is off on Measurements, because Back skips Signup there. Test: render/onboardingLayoutReduceMotion.
- src/app/(tabs)/food.tsx: on the calories card, unknown fibre shows a dash, not 0g, matching Summary and Nutrition. Test: render/foodCalorieCard.
- src/app/+native-intent.tsx: a link into the running app that names onboarding Done, or the paywall while signed out, goes to the launch gate. It reuses resumeTarget; signed in means queueAccount() is set, or Clerk is off. Test: render/coldStartDeepLink.

LAST CHECKS (round 546)
- tsc: 0 errors.
- Render project: 527 suites, 3,109 tests, all passing.
- Full Jest at round 538: 746 suites, 6,149 tests. It has not been run since the last three fixes.

DECISIONS
- New strings go in en only (Isa, 25 Nov). This clashes with the "en, es and fr" rule in CLAUDE.md.
- Swipe back off on Measurements is listed under Row 31 in OWNER_CHECKS_phase4.md for a device check by Isa.

GOTCHAS
- Use Node 22: ~/.nvm/versions/node/v22.23.5/bin. The default shell is Node 24.
- Put --selectProjects before --ci. Use exact test file paths.
- src/lib/purchases.ts does not exist. RevenueCat lives in src/lib/purchases/revenuecat.ts and src/lib/billing/purchases.ts.
- The test setup never sets a queue account, so a signed-in link to the paywall is not exercised.

NOT FIXED / PARKED
- Plan card "?? 0" on Summary. Dev-only today, because the plan is empty in release.
- A fast second tap on the one-tap gym log shows the success toast twice, though only one session is written.
- Signup: "Use a different email" keeps the old code, Verify is not blocked during Resend, and two placeholders are hard-coded.
- The paywall trial line uses TRIAL_DAYS = 7, not the store's own value. Owner check.
- Any other link into a running app while signed out still opens its screen, for example lume://food. Design call for Isa.
- From the earlier handover:
  - Whole-pound weights read back 0.1 lb off.
  - Training days never reach the server.
  - A heavy user on a low target gets protein and fat above calories.
  - Targets shows figures when inputs are missing.
  - One live photo scan is still owed on the new default scan model.
  - The WHOOP and Strava attribution items.
  - The parked cuisine cap and sex gate.

NEXT
Soak-read src/app/ai-consent.tsx, then continue in sorted order. Run full Jest at the next checkpoint.