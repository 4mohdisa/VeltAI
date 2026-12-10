# Lume Loop Notes: Phase 4 (round 540)

NOT FINISHED. Branch loop/phase4 only. Never use ask. Never stop while a row is DIFFERENT or PARTIAL. No git by manager or Claude Code. Never touch src/components/body or body figure code. Never import or run scripts/trimOnboardingPng.js. English only (Isa 25 Nov). Max 5 numbered steps per prompt.

## Status
- BUILT: 42; 39 (data only, device checks pending); 36 (device check pending); 41 (owner check pending); 20 (live label scan passed 513; photo scan owner check pending).
- PARTIAL: 31 soak, counter 0 of 10. Round 539 found a bug (swipe back on Measurements), fixed. Counter restarts after a clean follow-up.
- Last full checkpoint: 538 green (746 suites, 6,149 tests, tsc 0).

## Next
1. Round 540: the one allowed follow-up for the 539 flag. Run node test src/__tests__/screenTransitions.test.ts, the render test onboardingLayoutReduceMotion (3 of 3), tsc and eslint on the two changed files.
2. A clean follow-up adds 1 to the counter. A new bug resets it to 0.
3. Onboarding read list is complete (all files, including _layout.tsx and index.tsx). Next hunts: next unread file outside onboarding, sorted list, skipping read ones.
4. Soak to 10 of 10, then stop only when every row is BUILT or EXACT.

## Owner checks (OWNER_CHECKS_phase4.md)
Row 36 @2x and @3x device check incl. stretch. Row 41 WHOOP terms and logo, Apple Health artwork and icon, Strava button and files, Strava agreement, gym logo device check. Row 39 wording, failure lines, kg/lb log, real Health body mass. Goals 66 lb. Three custom food. Gemini live photo scan on new default; confirm prices. Rotate Gemini test key. Maestro install. E2E account. Hosted migrations. Native review of es and fr customFood.calorieError. Row 42 device check. Haptic and Reduce Motion on done (device). Done swipe-back cannot be used on device. Isa to confirm: Done refused for signed-in users too. Device check: Done hand-off removes onboarding stack. Training days stored on device only (needs backend field, Isa decides). Confirm App Store trial is 7 days (paywall uses TRIAL_DAYS). Confirm language rule for new strings. Swipe back off on Measurements (device check, round 539).

## Blocked on Isa (do not retry)
Scan calibration; Idempotency-Key; hosted unit migrations; log bounds; non-ASCII digits; minus sign; unknown units; whole-gram chips; Clerk; SDK 57; npm audit; nested screens; streak for imports; Ask Lume 402; aiBrain 403 consent push; label scan router.back; app-wide double back; Continue double tap (dietary, onboarding push and cuisine); saveScannedItem check; privacy AI switch; saved meals servings; unread queue; deep links; meal history back pill; privacy Back; food tab Retry; useEnergyRange week check; sex and target weight gate; week carbs and fibre per source; subscription Try again and restore lag; consent-date read; preferences dash wording; Energy This week vs Training; useGymRange held sessions at midnight; kcal on per 100 g when kJ chosen; one-tap plus double tap; 66 lb lower bound; onboarding cuisine cap wording; calorie target card before targets; cuisine POST not checked against library; pounds typed whole read back 0.1 lb off; heavy user on low target; no way back to recommendation once adjusted.

## Parked (post launch)
- Signup: 'Use a different email' keeps the old code; Verify not blocked while Resend runs; placeholders you@example.com and 123456 not translated.
- Row 36: check-assets.mjs ignores assets/onboarding; re-export from 1024 px originals (not in repo).
- es and fr missing: figureLabel, figureLabelBack, accountDetails.loadFailed, appleHealthHint, Health purpose, poweredByStrava, kJ, dashboard kilojoule.
- Measurements: '3 to 8 ft' message; cleared cm box brings back ft/in values.
- Cleanup: wholeNumber copied in measurements, body-type and targets; three pick timers (goal, activity, body type); new-day effect; RecipesList and SavedMealsList; restore logic; three Gemini clients; queue key in 8 test files; expo-router mocks.
- Navigation: onboarding or paywall on top of tabs could leave old tabs entry. Check on device.
- Repeat push during slide (goal, activity, training days, body type, cuisine, targets, welcome Get Started).
- Paywall: trial line says 7 days from code; failed purchase toast uses info tone, failed restore uses error tone; Try again on plans has no unmount guard.
- Tooling: go test does not load backend/.env. Loop script: accept clean tsc with no Jest when no file changed.
- Reduce Motion: useReduceMotion starts false.
- Row 41: WHOOP glyph until official file; Strava sessions no attribution.
- Screens: calories card hides on failed read; net 0 shows +0; long-press delete meal; Insights skeleton during consent; Restore no busy state; winback bounces when plan unknown; chip double tap counts once; targets range error keeps old language if system language changes while open.
- Goals Reset shows done when nothing changed. Account read before save can land after it.
- Custom food: unreadable fibre dropped; name has no length limit.
- Label scan: negative figure clamps to 0; angled labels untested; prompt untested against live Gemini.
- Weigh-ins: server future date; useBodyWeight treats non lb unit as kg; 661.4 lb accepted.

## Decisions
Calorie floor 1500 (1200 female); target raised never lowered on sex change. Custom goals per account; cleared on sign-out, expiry, account switch, Reset. Deletion: Clerk first; 404 means deleted. Only purchases.ts (src/lib/purchases/revenuecat.ts via src/lib/billing/purchases.ts) imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account. Legal links open lume.fit. Manual entries win over Health. Health read off by default; steps read only. Feedback: lume.feedbackDontAskAgain; sign-out clears. Held rows stay visible during retry. Week footnote: largest remainder. Account name 50 char cap. Unknown numbers show a dash, never zero. Label scan: Save blocked while energy, protein, carbs or fat blank. Body weight band 30 to 300 kg; note 140 chars. Row 36 @3x resized 1.5 times @2x. BrandIcon follows Row 41. Live AI only in row 20 and owner checks, 30 a day. Signed-out resume never targets /onboarding/done or /onboarding/paywall; signed-in Done also refused. Done gesture back disabled. Measurements gesture back disabled (round 539, Isa to confirm on device). Jev advisory only. Max 5 steps per prompt. English only per Isa's 25 Nov override. Soak hunts follow the order in the notes, not Jev's calc-bug picks.

## Gotchas
nvm use 22 or PATH ~/.nvm/versions/node/v22.23.5/bin; default shell is Node 24. TZ Australia/Adelaide. Jest: --selectProjects render BEFORE --ci. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. Go needs -count=1. New en-only keys go on ENGLISH_ONLY. A 500 is retried, so failing reads use 400. Never sed with && in a replacement. Never git stash. zsh: quote globs. Read branch from .git/HEAD. Automatic 'tests not run' flag fires on clean hunts with no file change.

## Not fixed
Carbs floored at 0. Setting change during launch read can lose. addUnread replaces newer with older. Shared useApi: older read can land after newer. Energy equal intake and burn shows blue. CHECKPOINT_phase4.md not git ignored. 661.4 lb accepted. Server weigh-in future date accepted. 1024 px onboarding originals not in repo. Training days never reach the server. Label scan prompt untested against live Gemini. Whole-pound weights read back 0.1 lb off. Heavy user on low target: protein and fat exceed calories. Node test screenTransitions.test.ts not run in round 539 (round 540 runs it).

## Loop log
414 to 469 build; 470 to 488 fixes; 485, 489, 506, 511 checkpoints; 497 Row 39 BUILT; 499 Row 41 audit; 508 and 509 Row 36 BUILT; 510 soak clean; 513 Row 20 live label scan passed; 515 soak 3; 516 to 518 preview, done, dietary; 520 resume fix; 521 checkpoint green; 522 to 528 hunts; 529 measurements BUG FIXED; 530 measurements clean; 531 targets BUG FIXED; 532 Targets follow-up clean; 533 checkpoint green; 534 paywall CLEAN; 535 welcome CLEAN; 536 signup BUG FIXED; 537 signup follow-up CLEAN; 538 full checkpoint green (746 suites, 6,149 tests, tsc 0); 539 onboarding hunt BUG FIXED (Measurements swipe back, _layout.tsx); 540 follow-up for 539 (running).