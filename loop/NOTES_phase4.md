# Lume Loop Notes: Phase 4 (round 530)

NOT FINISHED. Branch loop/phase4 only. Never use ask. Never stop while a row is DIFFERENT or PARTIAL. No git by manager or Claude Code. Never touch src/components/body or body figure code. Never import or run scripts/trimOnboardingPng.js. Max 5 numbered steps per prompt (loop script limit; the brief's 8 was rejected at 6). Up to 3 screens of one kind.

## Status
- BUILT: 42; 39 (data only, device checks pending); 36 (device check pending); 41 (owner check pending); 20 (live label scan passed 513; photo scan owner check pending).
- PARTIAL: 31 soak, counter 0 of 10 (reset by the round 529 bug).
- 529 measurements.tsx BUG FIXED: changeHeightUnit uses heightToCm() for both switches. One render test (153.5 and 151.4 keep their value). tsc 0 errors.
- 528 type check clean. 527 cuisine.tsx CLEAN. 526 training-days.tsx CLEAN. 525 activity.tsx CLEAN. 524 goal.tsx CLEAN.

## Next
1. Round 530 (pending): run the four other measurements render test files; then hunt src/app/onboarding/body-type.tsx. Read only unless a new bug is found.
2. CLEAN hunt adds 1 to the counter; a new bug resets it to 0.
3. Soak to 10 of 10.
4. Stop only when every row is BUILT or EXACT and the soak exit rule is met.

## Owner checks (OWNER_CHECKS_phase4.md)
Row 36 @2x and @3x device check incl. stretch. Row 41 WHOOP terms and logo, Apple Health artwork and icon, Strava button and files, Strava agreement, gym logo device check. Row 39 wording, failure lines, kg/lb log, real Health body mass. Goals 66 lb. Three custom food. Gemini live photo scan on new default; confirm prices. Rotate Gemini test key. Maestro install. E2E account. Hosted migrations. Native review of es and fr customFood.calorieError. Row 42 device check. Haptic and Reduce Motion on done (device). Done swipe-back cannot be used on device. Isa to confirm: Done refused for signed-in users too. Device check: Done hand-off removes onboarding stack. Training days answer stored on device only; Goals shows 3 to 4 days after sign-out or on a new device (needs backend field, Isa decides).

## Blocked on Isa (do not retry)
Scan calibration; Idempotency-Key; hosted unit migrations; log bounds; non-ASCII digits; minus sign; unknown units; whole-gram chips; Clerk; SDK 57; npm audit; nested screens; streak for imports; Ask Lume 402; aiBrain 403 consent push; label scan router.back; app-wide double back; Continue double tap (dietary, onboarding push and cuisine); saveScannedItem check; privacy AI switch; saved meals servings; unread queue; deep links; meal history back pill; privacy Back; food tab Retry; useEnergyRange week check; sex and target weight gate; week carbs and fibre per source; subscription Try again and restore lag; consent-date read; preferences dash wording; Energy This week vs Training; useGymRange held sessions at midnight; kcal on per 100 g when kJ chosen; one-tap plus double tap; 66 lb lower bound; onboarding cuisine cap wording; calorie target card before targets (step 6); cuisine POST not checked against library (backend goals.go:180-183 checks only on preferences update); pounds typed whole read back 0.1 lb off (326 of 596 values; keep typed lb in store or store weight more precisely).

## Parked (post launch)
- Row 36: check-assets.mjs ignores assets/onboarding; re-export from 1024 px originals (not in repo).
- es and fr missing: figureLabel, figureLabelBack, accountDetails.loadFailed, appleHealthHint, Health purpose, poweredByStrava, kJ, dashboard kilojoule.
- Measurements: '3 to 8 ft' message for in range feet and inches outside 100 to 250 cm; cleared cm box brings back earlier ft/in values.
- Cleanup: wholeNumber (also local in measurements and body-type); new-day effect; RecipesList and SavedMealsList; restore logic; three Gemini clients; queue key in 8 test files; isSessionExpired; expo-router mocks; icon size token; saved step stays at /onboarding/done after finish; goal and activity share duplicate timer and pick code.
- Navigation: if onboarding or the paywall opens on top of the tabs, the Done replace could leave the old tabs entry underneath. Check on device.
- Goal, activity, training days and cuisine: repeat push during slide (same family as Continue double tap).
- Tooling: go test does not load backend/.env. Loop script: accept clean tsc with no Jest when no file changed.
- Reduce Motion: useReduceMotion starts false; language change during done beat re-fires haptic.
- Row 41: WHOOP glyph until official file; Strava sessions no attribution.
- Screens: calories card hides on failed read; net 0 shows +0; refused delete no message; long-press delete meal; Insights skeleton during consent; plan.tsx stale Synced; Restore no busy state; winback bounces when plan unknown; chip double tap counts once.
- Goals Reset shows done when nothing changed. Account read before save can land after it.
- Custom food: unreadable fibre dropped; name has no length limit.
- Label scan: negative figure clamps to 0 and shows as read; angled labels untested; prompt untested against live Gemini.
- Weigh-ins: server future date; useBodyWeight treats non lb unit as kg; 661.4 lb accepted.

## Decisions
Calorie floor 1500 (1200 female); target raised never lowered on sex change. Custom goals per account; cleared on sign-out, expiry, account switch, Reset. Deletion: Clerk first; 404 means deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account. Legal links open lume.fit. Manual entries win over Health. Health read off by default; steps read only. Feedback: lume.feedbackDontAskAgain; sign-out clears. Held rows stay visible during retry. Week footnote: largest remainder. Account name 50 char cap. Unknown numbers show a dash, never zero. Label scan: blank total shows dash; Save blocked while energy, protein, carbs or fat blank. Body weight band 30 to 300 kg; note 140 chars. Row 36 @3x resized 1.5 times @2x; stretch accepted. BrandIcon follows Row 41: official files, never redrawn. Live AI only in row 20 and owner checks, 30 a day. Signed-out resume never targets /onboarding/done or /onboarding/paywall; signed-in Done also refused. Done gesture back disabled. Jev advisory only. Max 5 steps per prompt (loop script rejected 6).

## Gotchas
nvm use 22; TZ Australia/Adelaide. Jest: path after --ci; --selectProjects render for .render.test.tsx; .test.ts runs in node project. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. Go needs -count=1. New en-only keys go on ENGLISH_ONLY. A 500 is retried, so failing reads use 400. Never sed with && in a replacement. Never git stash. zsh: quote globs. Read branch from .git/HEAD.

## Not fixed
Carbs floored at 0. Setting change during launch read can lose. addUnread replaces newer with older. Shared useApi: older read can land after newer. Energy equal intake and burn shows blue. CHECKPOINT_phase4.md not git ignored. 661.4 lb accepted. Server weigh-in future date accepted. 1024 px onboarding originals not in repo. Continue double tap pushes twice (parked). Label scan prompt untested against live Gemini (next AI contract check, log in AI_TEST_LOG.md).

## Loop log
414 to 469 build; 470 to 488 fixes; 485, 489, 506, 511 checkpoints; 497 Row 39 BUILT; 499 Row 41 audit; 508 and 509 Row 36 BUILT; 510 soak clean; 513 Row 20 live label scan passed; 515 soak 3; 516 preview.tsx clean; 517 done.tsx double haptic fixed; 518 dietary.tsx clean; 520 resume fix; 521 checkpoint green; 522 goal.tsx hunt; 524 to 528 clean hunts (goal, activity, training days, cuisine, type check); 529 measurements.tsx BUG FIXED, counter 0; 530 measurements render tests and body-type.tsx hunt (pending).