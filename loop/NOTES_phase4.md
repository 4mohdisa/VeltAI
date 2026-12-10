# Lume Loop Notes: Phase 4 (round 554)

NOT FINISHED. Branch loop/phase4 only. Never ask. Never stop while a row is DIFFERENT or PARTIAL. No git by manager or Claude Code. Prompts capped at 5 numbered steps. Every prompt states: work only on loop/phase4, no branch switch.

## Status
- BUILT: 42; 36 (device check pending); 39 (data only, device checks pending); 41 (owner check pending); 20 (live label scan passed 513; photo scan owner check pending).
- PARTIAL: 31 soak. Counter 0 of 10. Round 553 bug in training.tsx (sessions read once, so a session logged from the empty state did not show) fixed with a re-read on store change and a render test. Counter reset to 0.
- Round 554 issued: soak read of src/app/dashboard/week.tsx. Result pending.
- Read so far in SOAK_READ_phase4.md: through src/app/dashboard/training.tsx. Next: week.tsx.

## Next
1. Soak read in sorted order. Clean adds 1.
2. A bug resets the counter to 0 and gets one follow-up round.
3. Soak to 10 of 10, then full checkpoint (full Jest, tsc, Go race for changed packages). Last full Jest was round 538: overdue. Stop only when every row is BUILT or EXACT.
4. 'Tests not run' flag on a clean hunt with no code change: accept, no extra round.

## Owner checks (detail in OWNER_CHECKS_phase4.md)
Row 36 @2x and @3x device check. Row 41 WHOOP and Strava files, Apple Health artwork, gym logo. Row 39 wording and kg or lb. Row 42 device check. Haptic and Reduce Motion on Done. Done hand-off removes onboarding stack. Swipe back off on Measurements. Done refused for signed-in users (Isa to confirm). Training days on device. TRIAL_DAYS 7 matches App Store. Native review of es and fr customFood.calorieError. Gemini live photo scan on new default. Rotate Gemini test key. Maestro install. E2E account. Hosted migrations. Meals today: today or picked Food day (Isa decides).

## Blocked on Isa (do not retry)
Scan calibration; Idempotency-Key; hosted unit migrations; log bounds; non-ASCII digits; minus sign; unknown units; whole-gram chips; Clerk; SDK 57; npm audit; nested screens; streak for imports; Ask Lume 402 wording; aiBrain 403 consent push; label scan router.back; app-wide double back; Continue double tap; saveScannedItem check; privacy AI switch; saved meals servings; unread queue; deep links; meal history back pill; privacy Back; food tab Retry; useEnergyRange week check; sex and target weight gate; week carbs and fibre per source; subscription Try again and restore lag; consent-date read; preferences dash wording; Energy This week vs Training; useGymRange held sessions at midnight; kcal on per 100 g when kJ chosen; one-tap plus double tap; 66 lb lower bound; onboarding cuisine cap wording; calorie target card before targets; cuisine POST not checked against library; heavy user on low target; no way back to recommendation once adjusted; signed-out links to other screens (lume://food); whether every signed-out link goes to the gate.

## Parked (post launch)
- Signup: 'Use a different email' keeps old code; Verify not blocked during Resend; placeholders not translated.
- Row 36: check-assets.mjs ignores assets/onboarding; re-export from 1024 px originals (not in repo).
- es and fr missing: figureLabel, figureLabelBack, accountDetails.loadFailed, appleHealthHint, Health purpose, poweredByStrava, kJ, dashboard kilojoule.
- Measurements: '3 to 8 ft' message; cleared cm box brings back ft and in values.
- Cleanup: wholeNumber copied in 3 screens; three pick timers; new-day effect; RecipesList and SavedMealsList; restore logic; three Gemini clients; queue key in 8 test files; expo-router mocks; noFabricatedData skips only // and * (fixed 550).
- Navigation: onboarding or paywall on top of tabs may leave old tabs entry. Check on device.
- Repeat push during slide (goal, activity, training days, body type, cuisine, targets, welcome).
- Paywall: trial line says 7 days from code; failed purchase toast tone; Try again has no unmount guard.
- Tooling: go test does not load backend/.env. Loop script: accept clean tsc with no Jest when no file changed.
- Reduce Motion: useReduceMotion starts false.
- Row 41: WHOOP glyph until official file; Strava sessions no attribution.
- Screens: calories card hides on failed read; net 0 shows +0; long-press delete meal; Insights skeleton during consent; Restore no busy state; winback bounces when plan unknown; chip double tap; targets range error keeps old language; Summary and Food say 'logged' for days with only pending or failed scans; week chart top label '1.1g' when week empty.
- Training: Summary gym week (index.tsx:124) also uses useGymRange, may be stale after a log; check when that file comes up. useGymRange reads new range after midnight with no loading state. A failed save leaves the screen stale until reopened.
- Summary Plan card '?? 0' from nextMeal.targetKcal (dev sample only). Gym: fast second tap shows success toast twice; if a later refresh fails the log button stays disabled.
- Goals Reset shows done when nothing changed. Account read before save can land after it.
- Custom food: unreadable fibre dropped; name has no length limit.
- Label scan: negative figure clamps to 0; angled labels untested; prompt untested against live Gemini.
- Weigh-ins: server future date; useBodyWeight treats non lb unit as kg; 661.4 lb accepted.
- Plan sample meal titles hard coded English (dev only); Add Meal slot relies on titles 'Breakfast', 'Lunch', 'Dinner'; usePlan reason unused.

## Decisions
Calorie floor 1500 (1200 female); target raised never lowered on sex change. Custom goals per account; cleared on sign-out, expiry, account switch, Reset. Deletion: Clerk first; 404 means deleted. Only src/lib/purchases/revenuecat.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account. Legal links open lume.fit. Manual entries win over Health. Health read off by default; steps read only. Feedback: lume.feedbackDontAskAgain; sign-out clears. Week footnote: largest remainder. Account name 50 char cap. Unknown numbers show a dash, never zero. Label scan: Save blocked while energy, protein, carbs or fat blank. Body weight band 30 to 300 kg; note 140 chars. Row 36 @3x resized 1.5 times @2x. Live AI only in row 20 and owner checks, 30 a day. Signed-out resume never targets /onboarding/done or /onboarding/paywall; signed-in Done also refused. Done and Measurements gesture back disabled. Link into running app naming a refused step goes to the launch gate. Ask Lume: Pro refusal keeps the question, daily limit shows unavailable, no answer is ''. Jev advisory only. Soak hunts follow the notes order, not Jev's picks. English only per Isa's 25 Nov override. Soak bug resets counter to 0. noFabricatedData skips /* and /** comment lines too. 'Tests not run' flag on clean no-change hunts accepted.

## Gotchas
Use Node 22: ~/.nvm/versions/node/v22.23.5/bin (default shell is Node 24). TZ Australia/Adelaide. Jest: --selectProjects render BEFORE --ci; exact test file paths. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. Go needs -count=1. New en-only keys go on ENGLISH_ONLY. A 500 is retried, so failing reads use 400. Never sed with && in a replacement. Never git stash. zsh: quote globs. Read branch from .git/HEAD. src/lib/purchases.ts does not exist; RevenueCat lives in src/lib/purchases/revenuecat.ts and src/lib/billing/purchases.ts.

## Not fixed
Carbs floored at 0. Setting change during launch read can lose. addUnread replaces newer with older. Shared useApi: older read can land after newer. Energy equal intake and burn shows blue. CHECKPOINT_phase4.md not git ignored. 661.4 lb accepted. Server weigh-in future date accepted. 1024 px onboarding originals not in repo. Training days never reach the server. Label scan prompt untested against live Gemini. Whole-pound weights read back 0.1 lb off. Heavy user on low target: protein and fat exceed calories. Any signed-out link into the app (e.g. lume://food) still opens its screen. Meals today shows the Food tab's picked day while the ring shows today. Full Jest not run since round 538 (checkpoint due).

## Loop log
414 to 469 build; 470 to 488 fixes; checkpoints 485, 489, 506, 511, 521, 533, 538, 546, 550; 497 Row 39 BUILT; 499 Row 41 audit; 508 and 509 Row 36 BUILT; 510 soak clean; 513 Row 20 live label scan passed; 515 to 518 preview, done, dietary; 520 resume fix; 522 to 549 hunts and fixes; 550 checkpoint green; 551 soak nutrition.tsx clean; 552 soak plan.tsx clean; 553 soak training.tsx bug found and fixed (counter reset to 0); 554 soak week.tsx issued (result pending).