# Lume Loop Notes: Phase 4 (round 601)

NOT FINISHED. Branch loop/phase4 only. Never ask. Never stop while a row is DIFFERENT or PARTIAL. No git writes. Prompts: max 8 numbered steps. One follow-up per flagged task.

## Status
- BUILT: 20 (owner check pending), 36, 39, 41 (owner check pending: WHOOP and Apple Health artwork), 42.
- PARTIAL: none.
- Row 31 soak: 1 of 10 (round 600 profile/index.tsx clean). Round 599 checkpoint green: tsc 0, Jest 754 suites, 6,198 tests. Go race 50 packages ok (round 596).
- Rows 37 and 38 are in BODY3D_PLAN.md (branch body3d). Never touch src/components/body.

## Next
1. Round 601: type check (step 1), soak NotificationSettingsList.tsx (clean: counter 2 of 10).
2. Round 602: soak profile/index.tsx failed first streak read: dashes or zeros. If bug: fix, one test, counter 0.
3. One new file per soak round until counter 10 of 10. Then stop if every row is BUILT or EXACT.

## Owner checks (OWNER_CHECKS_phase4.md)
Device checks rows 36, 39, 41, 42, log weight kg and lb. TRIAL_DAYS 7 vs App Store. Native review of es and fr customFood.calorieError. Live Gemini photo scan on new default. Rotate Gemini test key. Maestro install. E2E account. Hosted migrations. Meals today day choice. Strava API Agreement. WHOOP and Apple Health artwork downloads (row 41). Notifications off by default: reminder switches are on, nothing scheduled until iOS permission (Isa to decide).

## Blocked on Isa (do not retry)
Apple Health read scope. Scan calibration. Idempotency-Key. Hosted unit migrations. Log bounds. Non-ASCII digits. Minus sign. Unknown units. Whole-gram chips. Clerk. SDK 57. npm audit. Nested screens. Streak for imports. Ask Lume wording. aiBrain consent push. Label scan router.back. App-wide double back. Continue double tap. saveScannedItem check. Privacy AI switch. Saved meals servings. Unread queue. Deep links. Meal history back pill. Privacy Back. Food tab Retry. useEnergyRange week check. Sex and target weight gate. Week carbs and fibre per source. Subscription Try again and restore lag. Consent-date read. Preferences dash wording. Energy This week vs Training. useGymRange midnight. kcal per 100 g when kJ chosen. One-tap plus double tap. 66 lb lower bound. Onboarding cuisine cap. Calorie target card before targets. Cuisine POST check. Heavy user on low target. No way back to recommendation. Signed-out links. 0 eaten for unlogged days (history.tsx:79). kJ on kcal-only screens (history.tsx:167, :183). Meals today follows Food tab day.

## Parked (post launch)
- Signup and onboarding: old code kept on different email; placeholders untranslated; 1024 px originals not in repo; es and fr missing keys.
- Navigation and paywall: onboarding or paywall over tabs; trial line says 7 days from code; Try again has no unmount guard.
- Food and forms: double tap calls replace twice; barcode overlay hides Close up to 15 s; typed forms beyond label scan, custom food, New Recipe, quick add and body weight not checked.
- Cleanup: wholeNumber in 3 screens; RecipesList and SavedMealsList; three Gemini clients; expo-router mocks; calendar header split(''); history.tsx labelFor and isoDaysAgo repeat localDate.ts fromIso and addDays.
- Screens: calories card hides on failed read; net 0 shows +0; training re-read flashes skeleton; Summary gym week stale; Plan card '?? 0'; Goals Reset shows done; useGymRange old range after midnight. Calendar icon shared by Thinking of leaving and Weekly summary (duplicate only).
- Weigh-ins: future date accepted; non lb read as kg; 661.4 lb accepted.
- Test gaps: onboardingTargetsMissingMeasurements lacks deriveTargets null guard test; goalsWeighInHistory passes without API call; useHealthBodyMass has no own test file.
- Strava connect button has no busy spinner; no Strava or WHOOP asset seen on a device yet.

## Decisions
Calorie floor 1500 (1200 female). Custom goals per account. Deletion: Clerk first; 404 means deleted. Only src/lib/purchases/revenuecat.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default (notification reminder defaults under review). AI consent per account. Legal links open lume.fit. Manual entries win over Health. Health read off by default. Unknown numbers show a dash, never zero. Body weight band 30 to 300 kg. Live AI only in row 20 and owner checks, 30 a day. Jev advisory only. English only (Isa, 25 Nov). Soak bug resets counter to 0. Clean soak rounds run no tests. Account switch uses inline useSyncExternalStore pattern, no shared helper. Row 41 BUILT with owner check pending.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin. TZ Australia/Adelaide. Jest: --selectProjects before --ci; exact paths; zsh needs an array for several paths. Go needs -count=1 and LUME_TEST_DATABASE_URL on the command line (lume_test_local, localhost). New en-only keys go on ENGLISH_ONLY. A 500 is retried, so failing reads use 400. Never sed with && in a replacement. Never git stash. Never toEqual on render nodes. Every file under assets/brand must be in BRAND_ASSETS.md with its SHA-256.

## Not fixed
Carbs floored at 0. Setting change during launch read can lose. addUnread replaces newer with older. Shared useApi: older read can land after newer. Training days never reach server. Whole-pound weights read back 0.1 lb off. Heavy user on low target: protein and fat exceed calories. Signed-out lume://food still opens its screen. Whether kg/lb preference resets on account switch: not checked. Signing out mid-form also clears label scan and custom food (accepted). Strava connect has no busy spinner.

## Loop log
566 Go race green; 567 Row 42 BUILT; 568 Row 36 BUILT; 570 checkpoint green; 572 Row 39 BUILT; 577 Strava Connect button; 578 Powered by Strava logo; 579 label scan account switch; 581 custom-food account switch; 584 Apple Health glyph fixed; 585 checkpoint green; 586 row 41 parked as owner check; 587 new-recipe.tsx account switch fix; 590 quick-add account switch fix; 591 body weight check green; 592 gym exercise-progress closed; 593 history.tsx rewritten; 594 history.tsx clean; 595 heart glyph fixed, counter 0; 596 checkpoint green; 597 integrations.tsx clean; 598 setAppleHealth race fixed, counter 0; 599 checkpoint green (754 suites, 6,198 tests); 600 profile/index.tsx clean (counter 1); 601 type check and NotificationSettingsList.tsx soak.

## Soak
Counter 1 of 10. Log: loop/SOAK_READ_phase4.md. Next: one new file per round, no tests on clean rounds.