# Lume Loop Notes: Phase 4 (round 518)

NOT FINISHED. Branch loop/phase4 only. Never use ask. Never stop while a row is DIFFERENT or PARTIAL. No git by manager or Claude Code. Never touch src/components/body or body figure code. Never import or run scripts/trimOnboardingPng.js. Max 8 numbered steps per prompt.

## Status
- BUILT: 42; 39 (data only, device checks pending); 36 (device check pending); 41 (owner check pending); 20 (live label scan passed round 513; photo scan owner check pending).
- PARTIAL: 31 soak, counter 0 of 10 (517 found a bug in done.tsx and fixed it: double haptic and animation under Reduce Motion).
- Checkpoint 511 clean: tsc 0; Go race 50 packages ok; Jest 745 suites, 6,133 tests.

## Next
1. Round 518: soak round, hunt src/app/onboarding/dietary.tsx (read only, one small fix allowed with a test). Also read _layout.tsx and OnbScaffold for swipe back or restart during the done beat.
2. Soak to 10 of 10. A new bug resets the counter to 0; a clean or checked hunt adds 1.
3. Stop only when every row is BUILT or EXACT and the soak exit rule is met.

## Owner checks (OWNER_CHECKS_phase4.md)
Row 36 @2x and @3x device check incl. stretch. Row 41 WHOOP terms and logo, Apple Health artwork licence and icon, Strava button and Powered by files, Strava agreement, gym history logo device check. Row 39 wording, failure lines, kg and lb log, real Apple Health body mass. Goals 66 lb. Three custom food. Gemini live check: one passing photo scan on the new default; confirm Gemini prices in harness. Rotate Gemini test key. Maestro install. E2E account. Hosted migrations. Goals failure line. Native review of es and fr customFood.calorieError. Row 42 device check. Haptic and Reduce Motion snap on done screen (device).

## Blocked on Isa (do not retry)
Scan calibration; Idempotency-Key; hosted unit migrations; log bounds; non-ASCII digits; minus sign; unknown units; whole-gram chips; Clerk; SDK 57; npm audit; nested screens; streak for imports; Ask Lume 402; aiBrain 403 consent push; label scan router.back; app-wide double back; Continue double tap; saveScannedItem check; privacy AI switch; saved meals servings; unread queue; deep links; meal history back pill; privacy Back; food tab Retry; shared useEnergyRange week check; sex and target weight gate; week carbs and fibre per source; subscription Try again and restore lag; consent-date read; preferences dash wording; Energy This week versus Training; useGymRange held sessions at midnight; kcal on per 100 g lines when kJ chosen; one-tap plus double tap; 66 lb lower bound; onboarding cuisine cap wording; calorie target card shown before targets (step 6).

## Parked (post launch)
- Row 36: check-assets.mjs ignores assets/onboarding. Better: re-export both sizes from the 1024 px originals (not in repo).
- es and fr missing: figureLabel, figureLabelBack, accountDetails.loadFailed, appleHealthHint, Health purpose, poweredByStrava, kJ, dashboard kilojoule.
- Cleanup: wholeNumber; new-day effect; RecipesList and SavedMealsList; restore logic; three Gemini clients; queue key in 8 test files; isSessionExpired; expo-router mocks; icon size token.
- Tooling: go test does not load backend/.env; live tests use code default unless model passed.
- Reduce Motion: useReduceMotion starts false, so mount animations ignore it for the first frame (app wide helper). Language change during done beat re-fires haptic (done.tsx [t] dependency).
- Row 41: WHOOP card keeps drawn glyph until official file lands; Strava sessions can show with no attribution.
- Candidates: WeekEnergyCard i18n; 15 s launch wait; food pull to refresh blanks rows; WHOOP sessions no label; gym history capped at 200.
- Weigh-ins: server future date; stored rows outside band; useBodyWeight treats non lb unit as kg; 661.4 lb accepted in app.
- Screens: calories card hides on failed read; net 0 shows +0 kcal; refused delete no message; long-press delete meal; Insights skeleton during consent; exercise history skeleton; plan.tsx stale Synced; Restore Purchases no busy state; winback bounces when plan unknown; leaving same chip double tap counts once; feedback chip tapped twice before redraw stays selected.
- Goals: Reset shows done when nothing changed.
- Account: read before save can land after it; worker exit warning (untraced).
- Custom food: unreadable fibre dropped silently; server refusal after close logged in dev only; name has no length limit.
- Label scan: negative figure clamps to 0 and shows as read. Photographed or angled labels untested.

## Decisions
Calorie floor 1500 (1200 female); target raised, never lowered, on sex change. Custom goals per account; cleared on sign-out, expiry, account switch, Reset. Deletion: Clerk first; 404 means deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account. Legal links open lume.fit. Manual entries win over Health. Health read off by default; steps read only. Feedback: lume.feedbackDontAskAgain; sign-out clears; server accepts 13 app feature keys. Held rows stay visible during retry; skeleton only when nothing is held. Week footnote: largest remainder, sums to 100. Account name 50 char cap. Unknown numbers with nothing held show a dash, never zero. Back inside a screen: closeOrFallback('/profile'); custom food sheet closeOrFallback('/(tabs)/food'). Label scan: blank total shows dash; Save blocked while energy, protein, carbs or fat blank. Custom food 0 kcal saves. Quick taps: rebuild from current list with toggleValue. Body weight band 30 to 300 kg; note 140 chars. Row 36 @3x resized to 1.5 times @2x; stretch accepted for now. BrandIcon follows Row 41: official files, never redrawn. Live AI calls only in row 20 and owner-run checks, 30 a day. Round 517: done.tsx bug fixed, counter reset to 0. Round 518: dietary.tsx hunt chosen (Jev top pick agreed). Jev advisory only.

## Gotchas
nvm use 22; TZ Australia/Adelaide. Jest: put path after --ci; --selectProjects render for .render.test.tsx; .test.ts runs in node project. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. Go needs -count=1. New en-only keys go on ENGLISH_ONLY. A 500 is retried, so failing reads use 400. Never sed with && in a replacement. Never git stash. Detail sheet or form change needs a full checkpoint. zsh: quote globs. Read branch from .git/HEAD if git is forbidden.

## Not fixed
Carbs floored at 0. Setting change during launch read can lose. First-try kill gap in runOrQueueSequence. addUnread replaces newer with older. Macros account change shows zeros. Shared useApi: older read can land after newer. Dev catalog hits without macros log 0 g via quick add. Energy: equal intake and burn coloured blue. CHECKPOINT_phase4.md not git ignored. 66 lb refused though message names 66; 661.4 accepted. Scripts/trimOnboardingPng.js exports nothing and trims whole folder on load. Server weigh-in future date accepted; new band needs release before hosted deploy. 1024 px onboarding originals not in repo. Continue double tap and Create my account double tap push screens twice (parked). New done.tsx test not yet shown to fail on the old code.

## Loop log
414 to 469 build; 470 to 488 fixes; 485, 489, 506, 511 checkpoints; 490 to 496 audits; 497 Row 39 BUILT; 499 Row 41 audit; 502, 504 FeatureRatingForm clean; 505 feedback green; 507 and 510 rejected (prompt too long); 508 Row 36 resized; 509 Row 36 BUILT; 510 soak clean; 511 checkpoint; 512 Row 41 report (kept BUILT); 513 Row 20 live label scan passed; 514 Row 20 round; 515 soak round 3 chosen; 516 preview.tsx hunt clean (counter 3 of 10); 517 done.tsx bug fixed (double haptic under Reduce Motion), counter reset to 0 of 10; 518 soak round dietary.tsx chosen.