# Lume Loop Notes: Phase 4 (round 559)

NOT FINISHED. Branch loop/phase4 only. Never ask. Never stop while a row is DIFFERENT or PARTIAL. No git by manager or Claude Code.

## Status
- BUILT: 42, 36, 39, 41, 20 (owner checks pending on each).
- PARTIAL: 31 soak, counter 4 of 10 (554 to 557 clean).
- Round 558 checkpoint prompt was rejected (no branch rule). Reissued as round 559: tsc and full app Jest, no file changes. Last full Jest run: round 538 (overdue).

## Next
1. Read checkpoint. Red: fix first (one follow-up).
2. Soak read in sorted order from src/app/food/calendar.tsx. Clean adds 1.
3. A bug resets counter to 0 and gets one follow-up round.
4. Soak to 10 of 10, then full checkpoint (Jest, tsc, Go race for changed packages).
5. 'Tests not run' flag on a clean no-change hunt: accept.

## Owner checks (detail in OWNER_CHECKS_phase4.md)
Device checks rows 36, 39, 41, 42. Row 41 WHOOP, Strava, Apple Health artwork, gym logo. Row 39 wording, kg or lb. Haptic and Reduce Motion on Done. Done hand-off. Swipe back on Measurements. Done refused for signed-in users (Isa to confirm). Training days on device. TRIAL_DAYS 7 vs App Store. Native review of es and fr customFood.calorieError. Gemini live photo scan on new default. Rotate Gemini test key. Maestro install. E2E account. Hosted migrations. Meals today: today or picked Food day (Isa decides).

## Blocked on Isa (do not retry)
Scan calibration; Idempotency-Key; hosted unit migrations; log bounds; non-ASCII digits; minus sign; unknown units; whole-gram chips; Clerk; SDK 57; npm audit; nested screens; streak for imports; Ask Lume 402 wording; aiBrain 403 consent push; label scan router.back; app-wide double back; Continue double tap; saveScannedItem check; privacy AI switch; saved meals servings; unread queue; deep links; meal history back pill; privacy Back; food tab Retry; useEnergyRange week check; sex and target weight gate; week carbs and fibre per source; subscription Try again and restore lag; consent-date read; preferences dash wording; Energy This week vs Training; useGymRange held sessions at midnight; kcal on per 100 g when kJ chosen; one-tap plus double tap; 66 lb lower bound; onboarding cuisine cap wording; calorie target card before targets; cuisine POST not checked against library; heavy user on low target; no way back to recommendation once adjusted; signed-out links; 0 eaten for unlogged days in week averages.

## Parked (post launch)
- Signup: Use a different email keeps old code; Verify not blocked during Resend; placeholders untranslated.
- Row 36: check-assets.mjs ignores assets/onboarding; re-export from 1024 px originals (not in repo).
- es and fr missing: figureLabel, figureLabelBack, accountDetails.loadFailed, appleHealthHint, Health purpose, poweredByStrava, kJ, dashboard kilojoule.
- Measurements: '3 to 8 ft' message; cleared cm box brings back ft and in.
- Cleanup: wholeNumber in 3 screens; three pick timers; RecipesList and SavedMealsList; restore logic; three Gemini clients; queue key in 8 test files; expo-router mocks.
- Navigation: onboarding or paywall over tabs may leave old tabs entry. Check on device.
- Paywall: trial line says 7 days from code; failed purchase toast tone; Try again no unmount guard.
- Food add: fast double tap may reload flow; meal slot not forwarded on Scan and Barcode links.
- Tooling: go test does not load backend/.env. Reduce Motion: useReduceMotion starts false.
- Screens: calories card hides on failed read; net 0 shows +0; Insights skeleton during consent; Restore no busy state; winback bounces when plan unknown; targets range error keeps old language; Summary and Food say logged for pending scans; week chart top label 1.1g when empty.
- Training: Summary gym week stale after log; failed save leaves screen stale; fast second tap shows success toast twice.
- Summary Plan card '?? 0' (dev sample only); Add Meal slot relies on English meal names.
- Goals Reset shows done when nothing changed. Account read before save can land after it.
- Custom food: unreadable fibre dropped; no name length limit.
- Label scan: negative figure clamps to 0; angled labels untested; prompt untested against live Gemini.
- Weigh-ins: server future date; useBodyWeight treats non lb unit as kg; 661.4 lb accepted.

## Decisions
Calorie floor 1500 (1200 female); target raised never lowered on sex change. Custom goals per account; cleared on sign-out, expiry, account switch, Reset. Deletion: Clerk first; 404 means deleted. Only src/lib/purchases/revenuecat.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account. Legal links open lume.fit. Manual entries win over Health. Health read off by default; steps read only. Feedback: lume.feedbackDontAskAgain; sign-out clears. Week footnote: largest remainder. Account name 50 char cap. Unknown numbers show a dash, never zero. Label scan: Save blocked while energy, protein, carbs or fat blank. Body weight band 30 to 300 kg; note 140 chars. Row 36 @3x resized 1.5 times @2x. Live AI only in row 20 and owner checks, 30 a day. Signed-out resume never targets onboarding Done or paywall; signed-in Done also refused. Done and Measurements gesture back disabled. Ask Lume: Pro refusal keeps question; daily limit shows unavailable. Jev advisory only. English only per Isa's 25 Nov override. Soak bug resets counter to 0. 'Tests not run' flag on clean no-change hunts accepted.

## Gotchas
Use Node 22: ~/.nvm/versions/node/v22.23.5/bin (default shell is Node 24). TZ Australia/Adelaide. Jest: --selectProjects render BEFORE --ci; exact test file paths. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. Go needs -count=1. New en-only keys go on ENGLISH_ONLY. A 500 is retried, so failing reads use 400. Never sed with && in a replacement. Never git stash. Read branch from .git/HEAD. RevenueCat: src/lib/purchases/revenuecat.ts and src/lib/billing/purchases.ts (src/lib/purchases.ts does not exist).

## Not fixed
Carbs floored at 0. Setting change during launch read can lose. addUnread replaces newer with older. Shared useApi: older read can land after newer. Energy equal intake and burn shows blue. CHECKPOINT_phase4.md not git ignored. 661.4 lb accepted. Server weigh-in future date accepted. 1024 px onboarding originals not in repo. Training days never reach server. Label scan prompt untested live. Whole-pound weights read back 0.1 lb off. Heavy user on low target: protein and fat exceed calories. Signed-out lume://food still opens its screen. Meals today shows Food tab's picked day while ring shows today.

## Loop log
414 to 469 build; 470 to 488 fixes; checkpoints 485, 489, 506, 511, 521, 533, 538, 546, 550; 497 Row 39 BUILT; 499 Row 41 audit; 508 and 509 Row 36 BUILT; 510 soak clean; 513 Row 20 live label scan passed; 515 to 549 features, hunts and fixes; 550 checkpoint green; 551 to 552 nutrition, plan clean; 553 training bug fixed (counter reset); 554 to 557 clean (counter 4); 558 checkpoint rejected (branch rule missing); 559 checkpoint reissued.