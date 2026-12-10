# Lume Loop Notes: Phase 4 (round 595)

NOT FINISHED. Branch loop/phase4 only. Never ask. Never stop while a row is DIFFERENT or PARTIAL. No git writes. Prompts: max 5 numbered steps. One follow-up per flagged task.

## Status
- BUILT: 20 (owner check pending), 36, 39, 41 (owner check pending: WHOOP and Apple Health artwork), 42.
- PARTIAL: none.
- Row 31 soak: counter 1 of 10 (round 594 clean). Last green checkpoint 585 (tsc 0, Jest 752 suites, 6,190 tests). Go race last green 566.
- Rows 37 and 38 are in BODY3D_PLAN.md (branch body3d). Never touch src/components/body.

## Next
1. Round 595: heart glyph check, src/app/profile/index.tsx lines 175 and 191. Verify first, fix only if a glyph remains on the leaving row. A real fix resets the soak counter to 0.
2. Full checkpoint (tsc, Jest, Go race) after the glyph round.
3. Row 31 soak to 10 clean rounds, then stop if every row is BUILT or EXACT.

## Owner checks (OWNER_CHECKS_phase4.md)
Device checks rows 36, 39, 41, 42, log weight kg and lb. TRIAL_DAYS 7 vs App Store. Native review of es and fr customFood.calorieError. Live Gemini photo scan on new default. Rotate Gemini test key. Maestro install. E2E account. Hosted migrations. Meals today day choice. Strava API Agreement. WHOOP and Apple Health artwork downloads (row 41). Heart glyph on the Apple Health card: keep or replace.

## Blocked on Isa (do not retry)
Scan calibration, Idempotency-Key, hosted unit migrations, log bounds, non-ASCII digits, minus sign, unknown units, whole-gram chips, Clerk, SDK 57, npm audit, nested screens, streak for imports, Ask Lume wording, aiBrain consent push, label scan router.back, app-wide double back, Continue double tap, saveScannedItem check, privacy AI switch, saved meals servings, unread queue, deep links, meal history back pill, privacy Back, food tab Retry, useEnergyRange week check, sex and target weight gate, week carbs and fibre per source, subscription Try again and restore lag, consent-date read, preferences dash wording, Energy This week vs Training, useGymRange midnight, kcal per 100 g when kJ chosen, one-tap plus double tap, 66 lb lower bound, onboarding cuisine cap, calorie target card before targets, cuisine POST check, heavy user on low target, no way back to recommendation, signed-out links, 0 eaten for unlogged days (shows 0 kcal, history.tsx:79), kJ on kcal-only screens (history.tsx:167, :183), Meals today follows Food tab day.

## Parked (post launch)
- Signup and onboarding: old code kept on different email; placeholders untranslated; 1024 px originals not in repo; es and fr missing keys.
- Navigation and paywall: onboarding or paywall over tabs; trial line says 7 days from code; Try again has no unmount guard.
- Food and forms: double tap calls replace twice; barcode overlay hides Close up to 15 s; typed forms beyond label scan, custom food, New Recipe, quick add and body weight not checked.
- Cleanup: wholeNumber in 3 screens; RecipesList and SavedMealsList; three Gemini clients; expo-router mocks; calendar header split(''); history.tsx labelFor and isoDaysAgo repeat localDate.ts fromIso and addDays.
- Screens: calories card hides on failed read; net 0 shows +0; training re-read flashes skeleton; Summary gym week stale; Plan card '?? 0'; Goals Reset shows done; useGymRange old range after midnight.
- Weigh-ins: future date accepted; non lb read as kg; 661.4 lb accepted.
- Test gaps: onboardingTargetsMissingMeasurements lacks deriveTargets null guard test; goalsWeighInHistory passes without API call; useHealthBodyMass has no own test file.
- Strava connect button has no busy spinner; no Strava or WHOOP asset seen on a device yet.

## Decisions
Calorie floor 1500 (1200 female). Custom goals per account. Deletion: Clerk first; 404 means deleted. Only src/lib/purchases/revenuecat.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account. Legal links open lume.fit. Manual entries win over Health. Health read off by default; steps read only. Unknown numbers show a dash, never zero. Body weight band 30 to 300 kg. Live AI only in row 20 and owner checks, 30 a day. Jev advisory only. English only (Isa, 25 Nov). Soak bug resets counter to 0. Clean soak rounds run no tests. Account switch uses the inline useSyncExternalStore pattern (quick-add, history.tsx, new-recipe.tsx, label-scan, custom-food, body weight in goals.tsx), no shared helper. Gym exercise-progress has no typed fields; no change (round 592). Row 41 BUILT with owner check pending (round 595): artwork downloads are owner steps; Strava complete.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin. TZ Australia/Adelaide. Jest: --selectProjects before --ci; exact paths; zsh needs an array for several paths. Go needs -count=1. New en-only keys go on ENGLISH_ONLY. A 500 is retried, so failing reads use 400. Never sed with && in a replacement. Never git stash. Never toEqual on render nodes. Every file under assets/brand must be in BRAND_ASSETS.md with its SHA-256.

## Not fixed
Carbs floored at 0. Setting change during launch read can lose. addUnread replaces newer with older. Shared useApi: older read can land after newer. Training days never reach server. Whole-pound weights read back 0.1 lb off. Heavy user on low target: protein and fat exceed calories. Signed-out lume://food still opens its screen. Heart glyph on Settings leaving row (src/app/profile/index.tsx:175) open until round 595 check. Heart glyph on Apple Health toggle row (:191) changed in 584 and 589. Whether kg/lb preference resets on account switch: not checked. Signing out mid-form also clears label scan and custom food (accepted).

## Loop log
566 Go race green; 567 Row 42 BUILT; 568 Row 36 BUILT; 570 checkpoint green; 572 Row 39 BUILT; 577 Strava Connect button; 578 Powered by Strava logo; 579 label scan account switch; 581 custom-food account switch; 582 Apple Health card link icon; 584 Settings Apple Health glyph fixed on card; 585 checkpoint green; 586 row 41 parked as owner check; 587 new-recipe.tsx account switch fix; 588 New Recipe test files green; 589 Apple Health toggle row icon; 590 quick-add account switch fix; 591 body weight entry check green; 592 gym exercise-progress check closed, no change; 593 soak read history.tsx rejected (6 steps), rewritten; 594 soak read history.tsx clean (counter 1 of 10); 595 heart glyph check (in progress).

## Soak
Counter 1 of 10. Log: loop/SOAK_READ_phase4.md. Next: heart glyph check (round 595), then the next screen for a soak read.