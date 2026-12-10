# Lume Loop Notes: Phase 4 (round 604)

NOT FINISHED. Branch loop/phase4 only. Never ask. Never stop while a row is DIFFERENT or PARTIAL. No git writes. Prompts: max 8 numbered steps. One follow-up per flagged task.

## Status
- BUILT: 20 (owner check pending), 36, 39, 42.
- PARTIAL: 41. Strava done. WHOOP and Apple Health official artwork not in repo yet.
- Row 31 soak: counter 0 of 10. Last checkpoint round 599 green: tsc 0, Jest 754 suites, 6,198 tests. Go race 50 packages ok (round 596).
- Rows 37 and 38 are in BODY3D_PLAN.md (branch body3d). Never touch src/components/body.

## Next
1. Round 604 (running): quiet hours row waits for saved settings; run the four other notification test files. Counter stays 0.
2. Round 605: full render Jest project once (checkpoint, covers StreakCounter and notifications).
3. Row 41: try to fetch WHOOP and Apple Health artwork. If it needs Isa's download or login, park with link in OWNER_CHECKS_phase4.md and mark BUILT with 'owner check pending'.
4. Then one soak file per round until counter 10 of 10. Clean rounds run no tests.
5. Stop only when every row is BUILT or EXACT and the soak exit rule is met.

## Owner checks (OWNER_CHECKS_phase4.md)
Device checks for rows 36, 39, 41, 42; log weight kg and lb. TRIAL_DAYS 7 vs App Store. Native review of es and fr customFood.calorieError. Live Gemini photo scan on new default. Rotate Gemini test key. Maestro install. E2E account. Hosted migrations. Meals today day choice. Strava API Agreement. WHOOP and Apple Health artwork (row 41). Reminder switches on by default, held back only by iOS permission (Isa to confirm).

## Blocked on Isa (do not retry)
Apple Health read scope; scan calibration; Idempotency-Key; hosted unit migrations; log bounds; non-ASCII digits; minus sign; unknown units; whole-gram chips; Clerk; SDK 57; npm audit; nested screens; streak for imports; Ask Lume wording; aiBrain consent push; label scan router.back; app-wide double back; continue double tap; saveScannedItem check; privacy AI switch; saved meals servings; unread queue; deep links; meal history back pill; privacy Back; food tab Retry; useEnergyRange week check; sex and target weight gate; week carbs and fibre per source; subscription Try again and restore lag; consent-date read; preferences dash wording; energy This week vs Training; useGymRange midnight; kcal per 100 g when kJ chosen; one-tap plus double tap; 66 lb lower bound; onboarding cuisine cap; calorie target card before targets; cuisine POST check; heavy user on low target; no way back to recommendation; signed-out links; 0 eaten for unlogged days (history.tsx:79); kJ on kcal-only screens (history.tsx:167, :183); meals today follows Food tab day; failed first streak read dash vs earlier Gym-loaded numbers (Settings).

## Parked (post launch)
- Signup and onboarding: old code kept on different email; placeholders untranslated; 1024 px originals not in repo; es and fr missing keys.
- Navigation and paywall: onboarding or paywall over tabs; trial line says 7 days from code; Try again has no unmount guard.
- Food and forms: double tap calls replace twice; barcode overlay hides Close up to 15 s; typed forms beyond label scan, custom food, New Recipe, quick add and body weight not checked.
- Cleanup: wholeNumber in 3 screens; RecipesList and SavedMealsList; three Gemini clients; expo-router mocks; calendar header split(''); history.tsx labelFor and isoDaysAgo repeat localDate.ts.
- Screens: calories card hides on failed read; net 0 shows +0; training re-read flashes skeleton; Summary gym week stale; Plan card '?? 0'; Goals Reset shows done; useGymRange old range after midnight. Calendar icon shared by Thinking of leaving and Weekly summary.
- Accessibility: StreakCounter with unknown days reads '— day streak' (should say unknown).
- Weigh-ins: future date accepted; non lb read as kg; 661.4 lb accepted.
- Test gaps: onboardingTargetsMissingMeasurements lacks deriveTargets null guard test; goalsWeighInHistory passes without API call; useHealthBodyMass has no own test file.
- Strava connect button has no busy spinner.

## Decisions
Calorie floor 1500 (1200 female). Custom goals per account. Deletion: Clerk first; 404 means deleted. Only src/lib/purchases/revenuecat.ts imports RevenueCat. No health or body values in analytics. Analytics off by default. AI consent per account. Legal links open lume.fit. Manual entries win over Health. Health read off by default. Unknown numbers show a dash, never zero (Settings keeps dashes after a failed first streak read even if Gym loaded earlier; no loaded flag added). Body weight band 30 to 300 kg. Live AI only in row 20 and owner checks, 30 a day. Jev advisory only. English only (Isa, 25 Nov; overrides CLAUDE.md en/es/fr rule for new strings). Soak bug resets counter to 0. Clean soak rounds run no tests. Account switch uses inline useSyncExternalStore pattern, no shared helper.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin. TZ Australia/Adelaide. Jest: --selectProjects before --ci; exact paths; zsh needs an array for several paths. Go needs -count=1 and LUME_TEST_DATABASE_URL on the command line (lume_test_local, localhost). New en-only keys go on ENGLISH_ONLY. Never toEqual on render nodes. Every file under assets/brand must be in BRAND_ASSETS.md with its SHA-256.

## Not fixed
Carbs floored at 0. Setting change during launch read can lose. addUnread replaces newer with older. Shared useApi: older read can land after newer. Training days never reach server. Whole-pound weights read back 0.1 lb off. Heavy user on low target: protein and fat exceed calories. Signed-out lume://food still opens its screen. Whether kg/lb preference resets on account switch: not checked. Strava connect has no busy spinner. Quiet hours row opens while settings load (round 604 fixing). Thinking of leaving and Weekly summary share the calendar icon.

## Loop log
584 to 599 as before; 600 profile clean (counter 1); 601 NotificationSettingsList clean, tsc 0 (counter 2); 602 profile first streak read shows dash, not 0 (bug found, fixed, counter 0); 603 notifications list waits for saved settings (bug fixed, counter 0); 604 quiet hours row waits for load (running).

## Soak
Counter 0 of 10. Log: loop/SOAK_READ_phase4.md. Next: quiet hours load guard (round 604).