# Lume Loop Notes: Phase 4 (round 584)

NOT FINISHED. Branch loop/phase4 only. Never ask. Never stop while a row is DIFFERENT or PARTIAL. No git writes. One screen per prompt. Max 5 numbered steps per prompt (loop rule, round 583). One follow-up per flagged task.

## Status
- BUILT: 20 (owner checks pending), 36, 39, 42.
- PARTIAL: 41. Done: Strava connect button (577), Powered by Strava logo (578), Apple Health card link icon (582). Open: Settings Apple Health toggle glyph (profile/index.tsx:191, round 584 in progress); WHOOP and Apple artwork terms (owner, parked).
- Row 31 soak: counter 0 of 10. Last green checkpoint 570 (tsc 0, Jest 748 suites, 6,178 tests). Go race last green 566.
- Rows 37 and 38 moved to BODY3D_PLAN.md (branch body3d). Never touch src/components/body.

## Next
1. Round 584: Settings Apple Health toggle link icon (profile/index.tsx:191), with render test.
2. Row 41 close-out: mark BUILT with 'owner check pending' (WHOOP and Apple artwork terms parked).
3. Full checkpoint (tsc, full Jest, Go race). Write missing 559 entry in loop/CHECKPOINT_phase4.md and log in loop/SOAK_READ_phase4.md.
4. Soak: check src/app/food/new-recipe.tsx for account switch on typed form, then continue file by file at src/app/food/history.tsx.
5. All reopened rows BUILT and the rest BUILT or EXACT: Row 31 BUILT after 10 clean soak rounds, then stop.

## Owner checks (OWNER_CHECKS_phase4.md)
Device checks rows 36, 39, 41, 42, log weight kg and lb. TRIAL_DAYS 7 vs App Store. Native review of es and fr customFood.calorieError. Live Gemini photo scan on new default. Rotate Gemini test key. Maestro install. E2E account. Hosted migrations. Meals today day choice. Strava API Agreement. WHOOP and Apple Health artwork terms. Heart glyph question (line 270) settled for the card; update the line.

## Blocked on Isa (do not retry)
Scan calibration, Idempotency-Key, hosted unit migrations, log bounds, non-ASCII digits, minus sign, unknown units, whole-gram chips, Clerk, SDK 57, npm audit, nested screens, streak for imports, Ask Lume wording, aiBrain consent push, label scan router.back, app-wide double back, Continue double tap, saveScannedItem check, privacy AI switch, saved meals servings, unread queue, deep links, meal history back pill, privacy Back, food tab Retry, useEnergyRange week check, sex and target weight gate, week carbs and fibre per source, subscription Try again and restore lag, consent-date read, preferences dash wording, Energy This week vs Training, useGymRange midnight, kcal per 100 g when kJ chosen, one-tap plus double tap, 66 lb lower bound, onboarding cuisine cap, calorie target card before targets, cuisine POST check, heavy user on low target, no way back to recommendation, signed-out links, 0 eaten for unlogged days, Meals today follows Food tab day.

## Parked (post launch)
- Signup and onboarding: old code kept on different email; placeholders untranslated; 1024 px originals not in repo; es and fr missing keys.
- Navigation and paywall: onboarding or paywall over tabs; trial line says 7 days from code; Try again has no unmount guard.
- Food and forms: double tap calls replace twice; forms reset on account change (raise only with failing test); barcode overlay hides Close up to 15 s.
- Cleanup: wholeNumber in 3 screens; RecipesList and SavedMealsList; three Gemini clients; expo-router mocks; calendar header split('').
- Screens: calories card hides on failed read; net 0 shows +0; training re-read flashes skeleton; Summary gym week stale; Plan card '?? 0'; Goals Reset shows done; useGymRange old range after midnight.
- Custom food and label scan: no name length limit; negative clamps to 0; angled labels untested live.
- Weigh-ins: future date accepted; non lb read as kg; 661.4 lb accepted.
- Test gaps: onboardingTargetsMissingMeasurements lacks deriveTargets null guard test; goalsWeighInHistory passes without API call; useHealthBodyMass has no own test file.

## Decisions
Calorie floor 1500 (1200 female). Custom goals per account. Deletion: Clerk first; 404 means deleted. Only src/lib/purchases/revenuecat.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account. Legal links open lume.fit. Manual entries win over Health. Health read off by default; steps read only. Unknown numbers show a dash, never zero. Body weight band 30 to 300 kg. Live AI only in row 20 and owner checks, 30 a day. Jev advisory only. English only (Isa, 25 Nov). Soak bug resets counter to 0. Clean soak rounds run no tests. One screen per prompt. Row 41 stays PARTIAL until the Settings glyph is fixed (584). Round 583 prompt rejected for 7 steps; rewritten to 5.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin. TZ Australia/Adelaide. Jest: --selectProjects before --ci; exact paths. Go needs -count=1. New en-only keys go on ENGLISH_ONLY. A 500 is retried, so failing reads use 400. Never sed with && in a replacement. Never git stash. Never toEqual on render nodes. Use an array for multiple test paths in zsh.

## Not fixed
Carbs floored at 0. Setting change during launch read can lose. addUnread replaces newer with older. Shared useApi: older read can land after newer. Training days never reach server. Whole-pound weights read back 0.1 lb off. Heavy user on low target: protein and fat exceed calories. Signed-out lume://food still opens its screen. Strava connect button has no busy spinner. Signing out and back in mid-form clears label scan and custom food.

## Loop log
547 to 562 build and soak; 559 checkpoint (missing from CHECKPOINT file); 566 Go race green; 567 Row 42 BUILT; 568 Row 36 BUILT; 570 checkpoint green; 571 Row 39 PARTIAL; 572 Row 39 BUILT; 573, 575, 576 prompts rejected; 577 Strava Connect button; 578 Powered by Strava logo; 579 label scan account switch; 580 one screen rule; 581 custom-food account switch (2 tests); 582 Apple Health card link icon; 583 prompt rejected (7 steps), rewritten; 584 Settings Apple Health glyph.

## Soak
Counter 0 of 10. Log: loop/SOAK_READ_phase4.md. Next file after the new-recipe check: src/app/food/history.tsx.