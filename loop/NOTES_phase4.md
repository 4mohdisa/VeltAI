# Lume Loop Notes: Phase 4 (round 568)

NOT FINISHED. Branch loop/phase4 only. Never ask. Never stop while a row is DIFFERENT or PARTIAL. No git writes by manager or Claude Code. Prompts: max 8 numbered steps, up to 3 screens of one kind.

## Status
- Isa 8 Dec: Rows 42, 36, 39, 41 REOPENED. Order: 42, 36, 39, 41. Re-verify each against its items in PHASE4_ROWS.md before BUILT.
- Row 42 re-verified at 567 (4 items, mutation checks passed). Stays BUILT. Device check in OWNER_CHECKS.
- Row 20 BUILT (owner checks pending).
- Row 31 soak: counter 0 of 10. Last green checkpoint 566: tsc 0, Jest 747 suites / 6,155 tests, Go race 50 packages ok.
- Rows 37 and 38 moved to BODY3D_PLAN.md (branch body3d). Never touch src/components/body.

## Next
1. Round 568: Row 36 audit (ROW_AUDIT_phase4.md), set Row 36 BUILT or PARTIAL.
2. Then Row 39 audit, then Row 41 audit.
3. Fix label-scan.tsx and custom-food.tsx: typed figures kept on direct account switch. Test first. Soak counter stays 0 until fixed and a clean round follows.
4. Full checkpoint (tsc, full Jest, Go race) after the row audits. Log in loop/CHECKPOINT_phase4.md (write the missing 559 entry too) and loop/SOAK_READ_phase4.md.
5. Only when all four reopened rows are BUILT and every other row is BUILT or EXACT: set Row 31 BUILT after 10 clean soak rounds, then stop.

## Owner checks (OWNER_CHECKS_phase4.md)
Device checks rows 36, 39, 41, 42. TRIAL_DAYS 7 vs App Store. Native review of es and fr customFood.calorieError. Live Gemini photo scan on new default. Rotate Gemini test key. Maestro install. E2E account. Hosted migrations. Meals today day choice.

## Blocked on Isa (do not retry)
Scan calibration, Idempotency-Key, hosted unit migrations, log bounds, non-ASCII digits, minus sign, unknown units, whole-gram chips, Clerk, SDK 57, npm audit, nested screens, streak for imports, Ask Lume wording, aiBrain consent push, label scan router.back, app-wide double back, Continue double tap, saveScannedItem check, privacy AI switch, saved meals servings, unread queue, deep links, meal history back pill, privacy Back, food tab Retry, useEnergyRange week check, sex and target weight gate, week carbs and fibre per source, subscription Try again and restore lag, consent-date read, preferences dash wording, Energy This week vs Training, useGymRange midnight, kcal per 100 g when kJ chosen, one-tap plus double tap, 66 lb lower bound, onboarding cuisine cap, calorie target card before targets, cuisine POST check, heavy user on low target, no way back to recommendation, signed-out links, 0 eaten for unlogged days, Meals today follows Food tab day.

## Parked (post launch)
- Signup and onboarding: 'Use a different email' keeps old code; Verify not blocked during Resend; placeholders untranslated; check-assets ignores assets/onboarding; 1024 px originals not in repo; es and fr missing keys (figureLabel, figureLabelBack, accountDetails.loadFailed, appleHealthHint, Health purpose, poweredByStrava, kJ, dashboard kilojoule).
- Measurements, navigation, paywall: '3 to 8 ft' message; cleared cm box; onboarding or paywall over tabs; trial line says 7 days from code; failed purchase toast tone; Try again has no unmount guard.
- Food add and forms: double tap calls replace twice; meal slot not forwarded on Scan and Barcode links; forms reset on account change (raise only with a failing test); reading spinners with no Close (label-scan, barcode overlay).
- Cleanup: wholeNumber in 3 screens; three pick timers; RecipesList and SavedMealsList; restore logic; three Gemini clients; queue key in 8 test files; expo-router mocks; split vs spread; go test does not load backend/.env; useReduceMotion starts false.
- Screens: calories card hides on failed read; net 0 shows +0; Insights skeleton during consent; Restore no busy state; winback unknown plan; targets range error; Summary and Food say logged for pending scans; week chart 1.1g; training gym week stale, failed save stale, second tap toasts twice, re-read flashes skeleton; Plan card '?? 0'; Add Meal slot relies on English names; Goals Reset shows done; account read before save; useGymRange shows old range after midnight; barcode overlay hides Close up to 15 s; calendar header split('').
- Custom food: unreadable fibre dropped; no name length limit; kcal even when kJ chosen. Label scan: negative clamps to 0; angled labels and prompt untested live. Weigh-ins: future date accepted; non lb read as kg; 661.4 lb accepted. Food history: overlapping pull refresh and midnight re-read.
- Row 42 test gap: onboardingTargetsMissingMeasurements passes without the deriveTargets null guard (targets screen has its own check). Add a direct guard test later.

## Decisions
Calorie floor 1500 (1200 female); target raised never lowered on sex change. Custom goals per account; cleared on sign-out, expiry, account switch, Reset. Deletion: Clerk first; 404 means deleted. Only src/lib/purchases/revenuecat.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account. Legal links open lume.fit. Manual entries win over Health. Health read off by default; steps read only. Feedback: lume.feedbackDontAskAgain; sign-out clears. Week footnote: largest remainder. Account name 50 char cap. Unknown numbers show a dash, never zero. Label scan: Save blocked while energy, protein, carbs or fat blank. Body weight band 30 to 300 kg; note 140 chars. Row 36 @3x resized 1.5 times @2x. Live AI only in row 20 and owner checks, 30 a day. Signed-out resume never targets onboarding Done or paywall. Done and Measurements gesture back disabled. Ask Lume: Pro refusal keeps question; daily limit shows unavailable. Jev advisory only. English only per Isa's 25 Nov override. Soak bug resets counter to 0. Clean no-change soak rounds run no tests. 567: Row 31 not set BUILT (bug found in 566 review). 567: reopened rows re-verified before trusting BUILT. 568: Row 36 audit first, then 39, 41, then the account switch fix.

## Gotchas
Node 22: ~/.nvm/versions/node/v22.23.5/bin (default shell is Node 24). TZ Australia/Adelaide. Jest: --selectProjects before --ci; exact test file paths. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. Go needs -count=1. New en-only keys go on ENGLISH_ONLY. A 500 is retried, so failing reads use 400. Never sed with && in a replacement. Never git stash. Branch rule in every prompt: only loop/phase4. Server energy week endpoint always returns 7 days.

## Not fixed
Carbs floored at 0. Setting change during launch read can lose. addUnread replaces newer with older. Shared useApi: older read can land after newer. Energy equal intake and burn shows blue. CHECKPOINT_phase4.md not git ignored. 1024 px onboarding originals not in repo. Training days never reach server. Whole-pound weights read back 0.1 lb off. Heavy user on low target: protein and fat exceed calories. Signed-out lume://food still opens its screen. label-scan and custom-food keep typed figures on direct account switch (566, open).

## Loop log
414 to 469 build; 470 to 488 fixes; checkpoints 485, 489, 506, 511, 521, 533, 538, 546, 550, 559, 566; 497 Row 39 BUILT (pre-reopen); 508, 509 Row 36 BUILT (pre-reopen); 513 Row 20 live label scan passed; 549 Ask Lume 402 fix; 553 training fix; 554 to 566 clean; 567 Row 42 re-verified BUILT (4 items, mutation checks); 568 Row 36 audit started.