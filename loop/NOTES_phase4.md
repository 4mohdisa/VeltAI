# Lume Loop Notes: Phase 4 (round 511)

NOT FINISHED. Branch loop/phase4 only. Never use ask. Never stop while a row is DIFFERENT or PARTIAL. No git by manager or Claude Code. Never touch src/components/body. Never run scripts/trimOnboardingPng.js.

## Status
- BUILT: 42; 39 (data only, device checks pending); 41 (owner check pending); 36 (device check pending; stretch is 1 to 4 px on one side).
- PARTIAL: 31 soak, counter 2 of 10.
- Checkpoints: 506 tsc 0, Jest 744 of 745. 508 Jest 745 of 745 after resize. Go race last run 489.
- 511 (running): tsc, Go race, full Jest, Row 36 note wording, one line in CHECKPOINT_phase4.md.

## Next
- After 511: soak to 10 of 10 on screens not yet hunted. FeatureRatingForm is off the list (four clean hunts).
- Stop only when every row is BUILT or EXACT.

## Owner checks (OWNER_CHECKS_phase4.md)
Row 36 @2x and @3x device check including the 1 to 4 px stretch. Row 41 Strava, WHOOP, Apple Health artwork licence. Row 39 wording, failure lines, kg and lb log, real Apple Health body mass. Goals 66 lb. Three custom food. Gemini live label check. Maestro install. E2E account. Hosted migrations. Goals failure line, gym history logo. Native review of es and fr customFood.calorieError. Row 42 device check.

## Blocked on Isa (do not retry)
Scan calibration; Idempotency-Key; hosted unit migrations; log bounds; non-ASCII digits; minus sign; unknown units; whole-gram chips; Clerk; SDK 57; npm audit; nested screens; streak for imports; Ask Lume 402; aiBrain 403 consent push; label scan router.back; app-wide double back and Continue double tap; saveScannedItem check; privacy AI switch; saved meals servings; unread queue; deep links; meal history back pill; privacy Back; food tab Retry; shared useEnergyRange week check; sex and target weight gate; week carbs and fibre per source; subscription Try again and restore lag; consent-date read; preferences dash wording; Energy This week versus Training; useGymRange held sessions at midnight; kcal on per 100 g lines when kJ chosen; one-tap plus double tap; 66 lb lower bound.

## Parked (post launch)
- Row 36: check-assets.mjs ignores assets/onboarding. Better fix: re-export both sizes from the 1024 px originals (not in repo) instead of stretching.
- es and fr missing: figureLabel, figureLabelBack, accountDetails.loadFailed, appleHealthHint, Health purpose, poweredByStrava, kJ, dashboard kilojoule.
- Cleanup: wholeNumber; new-day effect; RecipesList and SavedMealsList; restore logic; three Gemini clients; queue key in 8 test files; isSessionExpired; expo-router mocks; icon size token.
- Candidates: WeekEnergyCard i18n; 15 s launch wait; food pull to refresh blanks rows; WHOOP sessions no label; gym history capped at 200.
- Weigh-ins: server accepts future date; stored rows outside band read back; useBodyWeight treats non lb unit as kg; 661.4 lb accepted in app.
- Screens: calories card hides on failed read; net 0 shows +0 kcal; refused delete no message; long-press delete meal; Insights skeleton during consent; exercise history skeleton; plan.tsx stale Synced; Restore Purchases no busy state; winback bounces when plan unknown; leaving same chip double tap counts once; feedback chip tapped twice before redraw stays selected.
- Goals: Reset shows done when nothing changed.
- Account: read before save can land after it; worker exit warning (untraced).
- Custom food: unreadable fibre dropped silently; server refusal after close logged in dev only; name has no length limit.
- Label scan: negative figure clamps to 0 and shows as read; new prompt untested against live Gemini.

## Decisions
Calorie floor 1500 (1200 female); target raised, never lowered, on sex change. Custom goals per account; cleared on sign-out, expiry, account switch, Reset. Deletion: Clerk first; 404 means deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account. Legal links open lume.fit. Manual entries win over Health. Health read off by default; steps read only. Feedback: lume.feedbackDontAskAgain; sign-out clears; server accepts 13 app feature keys. Held rows stay visible during retry; skeleton only when nothing is held. Week footnote: largest remainder, sums to 100. Account name 50 char cap. Unknown numbers with nothing held show a dash, never zero. Back inside a screen: closeOrFallback('/profile'); custom food sheet closeOrFallback('/(tabs)/food'). Label scan: blank total shows dash; Save blocked while energy, protein, carbs or fat blank. Custom food 0 kcal saves. Quick taps: callers that must not lose a tap rebuild from current list with toggleValue. Body weight band 30 to 300 kg; note 140 chars. Counter: new bug resets to 0; clean or checked hunt adds 1; checkpoints, close-outs, tooling, doc fixes, row audits, bug fixes do not change it. Jev advisory only. Live AI calls only in row 20, 30 a day. 508: 18 Row 36 @3x files resized by 1 px to exact 1.5 times @2x. 509: Row 36 set BUILT under the green rule; stretch accepted for now. 511: Row 36 note corrected to the real 1 to 4 px range.

## Gotchas
nvm use 22; TZ Australia/Adelaide. Jest: --selectProjects render --ci before exact paths; full run has no path args. onboardingAssets and sheetVariant tests are node project. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. Go needs -count=1. New en-only keys go on ENGLISH_ONLY. A 500 is retried, so failing reads use 400. Never sed with && in a replacement. Never git stash. Detail sheet or form change needs a full checkpoint. allText() fails on Food tab tree; use findAll. Render trees duplicate nodes per chip. zsh does not split multi-line variables.

## Not fixed
Carbs floored at 0. Setting change during launch read can lose. First-try kill gap in runOrQueueSequence. addUnread replaces newer with older. Macros account change shows zeros. Shared useApi: older read can land after newer. Dev catalog hits without macros log 0 g via quick add. Energy: equal intake and burn coloured blue. CHECKPOINT_phase4.md not git ignored. 66 lb refused though message names 66; 661.4 accepted. Scripts/trimOnboardingPng.js exports nothing and trims the whole folder on load. Server weigh-in future date accepted; new band needs release before hosted deploy.

## Loop log
414 to 469 build; 470 to 488 fixes; 485, 489, 506 checkpoints; 490 to 496 audits; 497 Row 39 BUILT; 499 Row 41 audit; 502, 504 FeatureRatingForm quick tap clean; 505 feedback files green; 507 and 510 rejected (prompt too long); 508 Row 36 images resized; 509 Row 36 BUILT; 510 soak FeatureRatingForm clean, prompt rewritten to five steps; 511 checkpoint.