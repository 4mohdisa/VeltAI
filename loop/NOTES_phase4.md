# Lume Loop Notes: Phase 4 (round 635)

NOT FINISHED. Branch loop/phase4 only. Never ask. Never stop while a row is DIFFERENT or PARTIAL. Never touch src/components/body, BODY3D_PLAN.md or body3d. Prompts max 5 steps. Every prompt says: work only on loop/phase4, no branch switch, push, merge or main. No git commands by Claude Code.

## Status
- BUILT: 20 (owner check pending), 36, 39 (data only), 41 (owner check pending), 42.
- Row 31 soak: counter 0 of 10.
- Last green checkpoint: round 630 (tsc 0; Jest 759 suites, 6,213 tests). Go race 50 packages ok (round 596).
- Rows 37 and 38 are in BODY3D_PLAN.md (branch body3d).

## Next
1. Round 635: full checkpoint (tsc and full Jest, no file changes).
2. Round 636 onward: soak in order: new-template, schedule, session, templates. Log each in loop/SOAK_READ_phase4.md.
3. A soak bug resets the counter to 0 and gets a test-first fix round.
4. A red checkpoint keeps the counter at 0.
5. Stop only when every row is BUILT or EXACT and the soak exit rule is met.

## Owner checks (OWNER_CHECKS_phase4.md)
Device checks for rows 36, 39, 41, 42; log weight kg and lb. TRIAL_DAYS 7 vs App Store. Native review of es and fr customFood.calorieError. Live Gemini photo scan on new default. Rotate Gemini test key. Maestro install. E2E account. Hosted migrations. Meals today day choice. Strava API Agreement. WHOOP logo zip and Apple Health artwork (row 41). Lines 269 to 271 overlap: merge once Isa acts. Reminders on by default, held back only by iOS permission (Isa to confirm).

## Blocked on Isa (do not retry)
Apple Health read scope; scan calibration; Idempotency-Key; hosted unit migrations; log bounds; non-ASCII digits; minus sign; unknown units; whole-gram chips; Clerk; SDK 57; npm audit; nested screens; streak for imports; Ask Lume wording; aiBrain consent push; label scan router.back; app-wide double back; continue double tap; saveScannedItem check; privacy AI switch; saved meals servings; unread queue; deep links; meal history back pill; privacy Back; food tab Retry; useEnergyRange week check; sex and target weight gate; week carbs and fibre per source; subscription Try again and restore lag; consent-date read; preferences dash wording; energy This week vs Training; useGymRange midnight; kcal per 100 g when kJ chosen; one-tap plus double tap; 66 lb lower bound; onboarding cuisine cap; calorie target card before targets; cuisine POST check; heavy user on low target; no way back to recommendation; signed-out links; 0 eaten for unlogged days (history.tsx:79); kJ on kcal-only screens (history.tsx:167, :183); meals today follows Food tab day; failed first streak read dash vs Gym numbers; calendar icon shared by Thinking of leaving and Weekly summary; 'day streak' caption under the dash.

## Parked (post launch)
- Signup and onboarding: old code kept on different email; placeholders untranslated; 1024 px originals not in repo; es and fr missing keys.
- Navigation and paywall: onboarding or paywall over tabs; trial line says 7 days from code; Try again has no unmount guard.
- Food and forms: double tap calls replace twice; barcode overlay hides Close up to 15 s; typed forms beyond label scan, custom food, New Recipe, quick add and body weight not checked. Unsave confirm may carry a previous account's dish id (saved.tsx:73-74, :109).
- Cleanup: wholeNumber in 3 screens; RecipesList and SavedMealsList; three Gemini clients; expo-router mocks; calendar header split(''); history.tsx labelFor and isoDaysAgo repeat localDate.ts; exercise-progress muscleName repeats MuscleChart muscleLabel; history session rows indented one level shallow.
- Em dash vs en dash: exercise-progress 'Best set' and log-session celebration use em dash; figureText uses en dash. One pass settles both.
- log-session volume counts unknown planned weight, sets or reps as 0; 'Only some of it' rows show plan unit, not user unit.
- Screens: calories card hides on failed read; net 0 shows +0; training re-read flashes skeleton; Summary gym week stale; Plan card '?? 0'; Goals Reset shows done; useGymRange old range after midnight.
- Muscle names show in English in every language (needs a decision before translation).
- Weigh-ins: future date accepted; non lb read as kg; 661.4 lb accepted.
- Test gaps: onboardingTargetsMissingMeasurements lacks deriveTargets null guard test; goalsWeighInHistory passes without API call; useHealthBodyMass has no own test file; Settings streak later-refresh-failure case.
- Settings unknown stat reads 'em dash, Longest' to screen readers; label could read 'Longest, not available yet' (new en key).
- Streak detail: Freezes reads label first, Longest and Sessions read number first (wording).
- Freeze sheet says '0-day streak' when current streak is 0.
- Strava connect button has no busy spinner. Try again on streak and Settings has no busy indicator while the read runs.

## Decisions
Calorie floor 1500 (1200 female). Custom goals per account. Deletion: Clerk first; 404 means deleted. Only src/lib/purchases/revenuecat.ts imports RevenueCat. No health or body values in analytics. Analytics off by default. AI consent per account. Legal links open lume.fit. Manual entries win over Health. Health read off by default. Unknown numbers show a dash, never zero. Body weight band 30 to 300 kg. Live AI only in row 20 and owner checks, 30 a day. Jev advisory only. English only (Isa, 25 Nov). Soak bug resets counter to 0. Clean soak rounds run no tests. Checkpoint rounds run full tsc and full Jest, no file changes. Red checkpoint keeps counter at 0. Account switch uses inline useSyncExternalStore pattern, no shared helper. Link rows in SettingsList honour disabled. Prompts capped at 5 steps. Streak notice hidden while Try again reads is KEPT. Photo capture keyed on queueSession. Unknown figures go through figureText and isKnownFigure (en dash). A flagged clean soak round (no tests by rule) is resolved by the next checkpoint round.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin. TZ Australia/Adelaide. Jest: --selectProjects before --ci; exact paths; zsh needs an array for several paths. Go needs -count=1 and LUME_TEST_DATABASE_URL on the command line (lume_test_local, localhost). New en-only keys go on ENGLISH_ONLY. Never toEqual on render nodes; compare booleans or counts. Keying a screen remounts it: re-look-up nodes after an account switch. Every file under assets/brand must be in BRAND_ASSETS.md with its SHA-256. No Prettier config: use ESLint only. allText() returns JSON text, not a list.

## Not fixed
Carbs floored at 0. Setting change during launch read can lose. addUnread replaces newer with older. Shared useApi: older read can land after newer. Training days never reach server. Whole-pound weights read back 0.1 lb off. Heavy user on low target: protein and fat exceed calories. Signed-out lume://food still opens its screen. kg/lb preference reset on account switch: not checked. Calendar icon shared by Thinking of leaving and Weekly summary. Neither streak screen shows busy indicator during Try again. label-scan.tsx may keep a captured photo across an account switch: unchecked. My dishes Unsave dialog across an account switch: not checked.

## Soak
Counter 0 of 10. Log: loop/SOAK_READ_phase4.md. Read and clean or fixed: src/app/food/ (full), gym/streak.tsx, exercise-progress.tsx, freeze.tsx, history.tsx (fixed 632), log-session.tsx (fixed 633), muscles.tsx (clean 634). Next: round 635 checkpoint, then new-template, schedule, session, templates.

## Loop log
613 full checkpoint green. 614 gymStreak Try again tests. 617 photo-capture bug, fixed 618 test first. 622 saved.tsx search text bug, fixed 623 test first. 624 and 625 full checkpoints green. 626 and 627 exercise-progress.tsx: missing values showed 0, fixed. 628 and 629 freeze.tsx stored-streak notice bug, fixed test first. 630 full checkpoint green (759 suites, 6,213 tests). 631 soak history.tsx, bug logged, counter reset. 632 history.tsx fix, test first, green. 633 soak log-session.tsx, bug fixed test first. 634 soak muscles.tsx, clean. 635 scheduled full checkpoint.