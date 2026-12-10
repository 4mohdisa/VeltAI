# Lume Loop Notes: Phase 4 (round 653)

NOT FINISHED. Branch loop/phase4 only. Never ask. Never stop while a row is DIFFERENT or PARTIAL. Never touch src/components/body, BODY3D_PLAN.md or body3d. Prompts ONE screen per round, max 5 steps. No git by Claude Code.

## Status
- BUILT: 20 (owner check pending), 36, 39 (data only), 41 (owner check pending), 42.
- Rows 37 and 38: in BODY3D_PLAN.md (branch body3d), not this loop.
- Row 31 soak counter: 0 of 10. Last green checkpoint: round 648 (tsc 0; Jest 763 suites, 6,220 tests). Go race 50 packages ok (round 596).

## Next
1. Round 653 (now): checkpoint. Full tsc, full Jest, dietary render tests, measurements.render.test.tsx, measurementsHeightRange.render.test.tsx. No file changes.
2. If green: soak onboarding/cuisine.tsx (Continue likely unguarded), then targets, preview, index, signup, paywall; then profile/about.tsx, profile/account.tsx. Check each tap navigate is a user tap first.
3. A red checkpoint keeps the counter at 0; fix test first the next round.
4. A soak bug resets the counter to 0 and gets a test-first fix the next round.
5. Stop only when every row is BUILT or EXACT and the soak exit rule is met.

## Owner checks (OWNER_CHECKS_phase4.md)
Device checks for rows 36, 39, 41, 42 (weigh-ins in kg and lb). TRIAL_DAYS 7 vs App Store. Native review of es and fr customFood.calorieError. Live Gemini photo scan on new default. Rotate Gemini test key. Maestro install. E2E account. Hosted migrations. Strava API Agreement. WHOOP logo zip and Apple Health artwork (row 41). Lines 269 to 271 overlap: merge once Isa acts. Reminders on by default, held back only by iOS permission (Isa to confirm).

## Blocked on Isa (do not retry)
Apple Health read scope; scan calibration; Idempotency-Key; hosted unit migrations; log bounds; non-ASCII digits; minus sign; unknown units; whole-gram chips; Clerk; SDK 57; npm audit; nested screens; streak for imports; Ask Lume wording; aiBrain consent push; label scan router.back; app-wide double back; continue double tap; saveScannedItem check; privacy AI switch; saved meals servings; unread queue; deep links; meal history back pill; privacy Back; food tab Retry; useEnergyRange week check; sex and target weight gate; week carbs and fibre per source; subscription Try again and restore lag; consent-date read; preferences dash wording; energy This week vs Training; useGymRange midnight; kcal per 100 g when kJ chosen; one-tap plus double tap; 66 lb lower bound; onboarding cuisine cap; calorie target card before targets; cuisine POST check; heavy user on low target; no way back to recommendation; signed-out links; 0 eaten for unlogged days (history.tsx:79); kJ on kcal-only screens (history.tsx:167, :183); meals today follows Food tab day; failed first streak read dash vs Gym numbers; calendar icon shared by Thinking of leaving and Weekly summary; 'day streak' caption under the dash.

## Parked (post launch)
- Signup and onboarding: old code kept on different email; placeholders untranslated; 1024 px originals not in repo; es and fr missing keys.
- Navigation and paywall: onboarding or paywall over tabs; trial line says 7 days from code; Try again has no unmount guard.
- Food and forms: double tap calls replace twice; barcode overlay hides Close up to 15 s; typed forms beyond label scan, custom food, New Recipe, quick add and body weight not checked; Unsave confirm may carry a previous account's dish id (saved.tsx:73-74, :109).
- Gym: session.tsx unknown sets shown as '?' (:161) and em dash empty box (:412); log-session volume counts unknown planned figures as 0; exercise-progress and celebration use em dash, figureText uses en dash; freeze sheet '0-day streak' at streak 0; useGymRange old range after midnight; new-template.tsx:43 planned weight with no unit shows kg; a schedule day set to a deleted workout keeps old copy.
- Cleanup: wholeNumber in 3 screens; RecipesList and SavedMealsList; three Gemini clients; expo-router mocks; calendar header split(''); history.tsx labelFor and isoDaysAgo repeat localDate.ts; muscleName repeats muscleLabel; history session rows indented shallow.
- Screens: calories card hides on failed read; net 0 shows +0; training re-read flashes skeleton; Summary gym week stale; Plan card '?? 0'; Goals Reset shows done; onboarding spinner and entry gate spinner have no screen reader label; Insights dismiss that fails on the server returns on next read.
- Muscle names show in English in every language (needs a decision).
- Weigh-ins: future date accepted; non lb read as kg; 661.4 lb accepted.
- Test gaps: onboardingTargetsMissingMeasurements lacks deriveTargets null guard test; goalsWeighInHistory passes without API call; useHealthBodyMass has no own test file; Settings streak later-refresh-failure case.
- Settings unknown stat reads 'em dash, Longest' to screen readers; streak detail reading order.
- Strava connect and streak Try again and Settings have no busy indicator while reading.

## Not fixed
Carbs floored at 0. Setting change during launch read can lose. addUnread replaces newer with older. Shared useApi: older read can land after newer. Training days never reach server. Whole-pound weights read back 0.1 lb off. Heavy user on low target: protein and fat exceed calories. Signed-out lume://food still opens its screen. kg/lb preference reset on account switch: not checked. label-scan.tsx may keep a captured photo across an account switch: unchecked. My dishes Unsave dialog across an account switch: not checked. LegalRedirect would step back twice under StrictMode (app does not use it).

## Decisions
Calorie floor 1500 (1200 female). Custom goals per account. Deletion: Clerk first; 404 means deleted. Only src/lib/purchases/revenuecat.ts imports RevenueCat. No health or body values in analytics. Analytics off by default. AI consent per account. Legal links open lume.fit. Manual entries win over Health. Health read off by default. Unknown numbers show a dash, never zero. Body weight band 30 to 300 kg. Live AI only in row 20 and owner checks, 30 a day. Jev advisory only. English only (Isa, 25 Nov). Soak bug resets counter to 0 and is fixed the next round, test first. Clean soak rounds run no tests. Checkpoint rounds run full tsc and full Jest, no file changes. Red checkpoint keeps counter at 0. Account switch uses inline useSyncExternalStore pattern, no shared helper. Link rows in SettingsList honour disabled. Prompts ONE screen per round, max 5 steps. Unknown figures go through figureText and isKnownFigure (en dash). Onboarding double push: use usePushOnce from src/lib/nav.ts. navigate in src/lib/nav.ts is still unguarded. A flagged report gets one follow-up round. 651 follow-up was flagged again (tsc not run); parked, moved on. 652 dietary fix: tsc not run, deferred to checkpoint 653. 653 chose checkpoint over cuisine (Jev 80% cuisine): the flagged report requires tsc and Jest first, and 652 tsc is unverified.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin. TZ Australia/Adelaide. Jest: --selectProjects node render --ci; exact paths. Go needs -count=1 and LUME_TEST_DATABASE_URL (lume_test_local, localhost). New en-only keys go on ENGLISH_ONLY. Never toEqual on render nodes. Keying a screen remounts it. Global expo-router mock's useFocusEffect runs only on mount: capture callbacks locally to test re-arm. No Prettier config: ESLint only. No git for Claude Code: check changed files with a /tmp marker and find -newer.

## Soak
Counter 0 of 10. Log: loop/SOAK_READ_phase4.md (append only). Done and clean or fixed: all gym and food files in src/app (22 files), insights.tsx, index.tsx, legal/privacy.tsx, legal/terms.tsx, onboarding/_layout.tsx, onboarding/activity.tsx, goal.tsx, body-type.tsx (double push fixed 645 to 647), onboarding/training-days.tsx (double push fixed 649), onboarding/measurements.tsx (double push fixed 650), onboarding/dietary.tsx (double push fixed 652, test first, 2 of 2 pass, tsc deferred). Next: cuisine, targets, preview, index, signup, paywall, profile/about.tsx, profile/account.tsx.

## Loop log
631 to 647: history, log-session, schedule, activity, goal and body-type bugs found and fixed test first (counter resets at 631, 637, 644, 646, 647). 634, 636, 638, 639, 641 to 643, 644 (_layout): clean. 635, 640 and 648 checkpoints green (648: 763 suites, 6,220 tests, tsc 0). 649: training-days double push fixed, counter reset. 650: measurements double push fixed, counter reset. 651: follow-up on measurements siblings, 5 of 5 suites green; flagged again for tsc not run (parked). 652: dietary double push confirmed, fixed with usePushOnce, new test passes 2 of 2, counter reset. 653: checkpoint (tsc, full Jest, targeted render tests, no file changes).