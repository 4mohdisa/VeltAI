# Lume Loop Notes: Phase 4 (round 574)

NOT FINISHED. Branch loop/phase4 only. Never ask. Never stop while a row is DIFFERENT or PARTIAL. No git writes. Prompts: max 5 numbered steps, one row step per round.

## Status
- Rows 42, 36, 39 BUILT. Row 39 follow-up (572): guard test added, 4 mutation checks failed as expected.
- Row 41: audit in round 574 (573 prompt rejected for 8 steps; rewritten to 5). Last reopened row.
- Row 20 BUILT (owner checks pending).
- Row 31 soak: counter 0 of 10. Last green checkpoint 570 (tsc 0, Jest 748 suites / 6,178 tests). Go race last green 566.
- Rows 37 and 38 are in BODY3D_PLAN.md (branch body3d). Never touch src/components/body.

## Next
1. Round 574: Row 41 audit. Set BUILT or PARTIAL (leftover to Parked).
2. Fix label-scan.tsx and custom-food.tsx: typed figures kept on direct account switch. Test first. Soak counter stays 0 until fixed and a clean round follows.
3. Full checkpoint (tsc, full Jest, Go race). Write the missing 559 entry in loop/CHECKPOINT_phase4.md and log in loop/SOAK_READ_phase4.md.
4. When all reopened rows are BUILT and every other row is BUILT or EXACT: set Row 31 BUILT after 10 clean soak rounds, then stop.

## Owner checks (OWNER_CHECKS_phase4.md)
Device checks rows 36, 39, 41, 42, and Log weight kg and lb. TRIAL_DAYS 7 vs App Store. Native review of es and fr customFood.calorieError. Live Gemini photo scan on new default. Rotate Gemini test key. Maestro install. E2E account. Hosted migrations. Meals today day choice.

## Blocked on Isa (do not retry)
Scan calibration, Idempotency-Key, hosted unit migrations, log bounds, non-ASCII digits, minus sign, unknown units, whole-gram chips, Clerk, SDK 57, npm audit, nested screens, streak for imports, Ask Lume wording, aiBrain consent push, label scan router.back, app-wide double back, Continue double tap, saveScannedItem check, privacy AI switch, saved meals servings, unread queue, deep links, meal history back pill, privacy Back, food tab Retry, useEnergyRange week check, sex and target weight gate, week carbs and fibre per source, subscription Try again and restore lag, consent-date read, preferences dash wording, Energy This week vs Training, useGymRange midnight, kcal per 100 g when kJ chosen, one-tap plus double tap, 66 lb lower bound, onboarding cuisine cap, calorie target card before targets, cuisine POST check, heavy user on low target, no way back to recommendation, signed-out links, 0 eaten for unlogged days, Meals today follows Food tab day.

## Parked (post launch)
- Signup and onboarding: Use a different email keeps old code; placeholders untranslated; 1024 px originals not in repo; es and fr missing keys.
- Navigation, paywall: onboarding or paywall over tabs; trial line says 7 days from code; Try again has no unmount guard.
- Food and forms: double tap calls replace twice; forms reset on account change (raise only with failing test); barcode overlay hides Close up to 15 s.
- Cleanup: wholeNumber in 3 screens; RecipesList and SavedMealsList; three Gemini clients; expo-router mocks; calendar header split('').
- Screens: calories card hides on failed read; net 0 shows +0; training re-read flashes skeleton; Summary gym week stale; Plan card '?? 0'; Goals Reset shows done.
- Custom food and label scan: no name length limit; negative clamps to 0; angled labels untested live.
- Weigh-ins: future date accepted; non lb read as kg; 661.4 lb accepted.
- Test gaps: onboardingTargetsMissingMeasurements lacks a deriveTargets null guard test; goalsWeighInHistory passes without the API call; useHealthBodyMass has no test file of its own.

## Decisions
Calorie floor 1500 (1200 female). Custom goals per account. Deletion: Clerk first; 404 means deleted. Only src/lib/purchases/revenuecat.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account. Legal links open lume.fit. Manual entries win over Health. Health read off by default; steps read only. Unknown numbers show a dash, never zero. Body weight band 30 to 300 kg. Live AI only in row 20 and owner checks, 30 a day. Jev advisory only. English only per Isa's 25 Nov override. Soak bug resets counter to 0. Clean soak rounds run no tests. 572: Row 39 follow-up used; Row 39 BUILT. 573: prompt rejected for 8 steps; rewritten to 5.

## Gotchas
Node 22 path above. TZ Australia/Adelaide. Jest: --selectProjects before --ci; exact paths. Go needs -count=1. New en-only keys go on ENGLISH_ONLY. A 500 is retried, so failing reads use 400. Never sed with && in a replacement. Never git stash.

## Not fixed
Carbs floored at 0. Setting change during launch read can lose. addUnread replaces newer with older. Shared useApi: older read can land after newer. Training days never reach server. Whole-pound weights read back 0.1 lb off. Heavy user on low target: protein and fat exceed calories. Signed-out lume://food still opens its screen. label-scan and custom-food keep typed figures on direct account switch (open, step 2).

## Loop log
547 to 562 build and soak; 559 checkpoint (missing from CHECKPOINT file); 566 Go race green; 567 Row 42 re-verified BUILT; 568 Row 36 audit BUILT; 570 checkpoint green; 571 Row 39 audit PARTIAL; 572 Row 39 follow-up BUILT; 573 prompt rejected (8 steps), not run.

## Soak
Counter 0 of 10. Log: loop/SOAK_READ_phase4.md. Next file after src/app/food/detail.tsx is src/app/food/history.tsx.