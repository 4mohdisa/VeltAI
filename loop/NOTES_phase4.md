# Lume Loop Notes: Phase 4 (round 620)

NOT FINISHED. Branch loop/phase4 only. Never ask. Never stop while a row is DIFFERENT or PARTIAL. No git commands by Claude Code. Prompts: max 5 numbered steps. One follow-up per flagged task. Never touch src/components/body, BODY3D_PLAN.md or body3d. Every prompt must say: work only on loop/phase4, no branch switch, push, merge or main.

## Status
- BUILT: 20 (owner check pending), 36, 39 (data only), 41 (owner check pending: WHOOP and Apple Health artwork), 42.
- Row 31 soak: counter 1 of 10 (round 619 quick-add read, no bug).
- Round 613 checkpoint green: tsc 0; Jest 756 suites, 6,204 tests. Round 618 added one render test file.
- Go race 50 packages ok (round 596).
- Rows 37 and 38 are in BODY3D_PLAN.md (branch body3d).

## Next
1. Round 620: checkpoint, full tsc and full Jest, no file changes (log line only).
2. Then soak file 6, src/app/food/label-scan.tsx (flagged in round 618: may keep photos across an account switch).
3. A soak bug resets the counter to 0 and gets a test-first fix round. A red checkpoint sets the counter to 0.
4. Stop only when every row is BUILT or EXACT and the soak exit rule is met.

## Owner checks (OWNER_CHECKS_phase4.md)
Device checks for rows 36, 39, 41, 42; log weight kg and lb. TRIAL_DAYS 7 vs App Store. Native review of es and fr customFood.calorieError. Live Gemini photo scan on new default. Rotate Gemini test key. Maestro install. E2E account. Hosted migrations. Meals today day choice. Strava API Agreement. WHOOP logo zip and Apple Health artwork (row 41). Lines 269, 270 and 271 overlap: merge once Isa acts. Reminder switches on by default, held back only by iOS permission (Isa to confirm).

## Blocked on Isa (do not retry)
Apple Health read scope; scan calibration; Idempotency-Key; hosted unit migrations; log bounds; non-ASCII digits; minus sign; unknown units; whole-gram chips; Clerk; SDK 57; npm audit; nested screens; streak for imports; Ask Lume wording; aiBrain consent push; label scan router.back; app-wide double back; continue double tap; saveScannedItem check; privacy AI switch; saved meals servings; unread queue; deep links; meal history back pill; privacy Back; food tab Retry; useEnergyRange week check; sex and target weight gate; week carbs and fibre per source; subscription Try again and restore lag; consent-date read; preferences dash wording; energy This week vs Training; useGymRange midnight; kcal per 100 g when kJ chosen; one-tap plus double tap; 66 lb lower bound; onboarding cuisine cap; calorie target card before targets; cuisine POST check; heavy user on low target; no way back to recommendation; signed-out links; 0 eaten for unlogged days (history.tsx:79); kJ on kcal-only screens (history.tsx:167, :183); meals today follows Food tab day; failed first streak read dash vs Gym-loaded numbers (Settings); calendar icon shared by Thinking of leaving and Weekly summary (Isa picks icon); visible streak caption 'day streak' under the dash (Isa: change or keep).

## Parked (post launch)
- Signup and onboarding: old code kept on different email; placeholders untranslated; 1024 px originals not in repo; es and fr missing keys.
- Navigation and paywall: onboarding or paywall over tabs; trial line says 7 days from code; Try again has no unmount guard.
- Food and forms: double tap calls replace twice; barcode overlay hides Close up to 15 s; typed forms beyond label scan, custom food, New Recipe, quick add and body weight not checked.
- Cleanup: wholeNumber in 3 screens; RecipesList and SavedMealsList; three Gemini clients; expo-router mocks; calendar header split(''); history.tsx labelFor and isoDaysAgo repeat localDate.ts.
- Screens: calories card hides on failed read; net 0 shows +0; training re-read flashes skeleton; Summary gym week stale; Plan card '?? 0'; Goals Reset shows done; useGymRange old range after midnight.
- Weigh-ins: future date accepted; non lb read as kg; 661.4 lb accepted.
- Test gaps: onboardingTargetsMissingMeasurements lacks deriveTargets null guard test; goalsWeighInHistory passes without API call; useHealthBodyMass has no own test file; Settings streak later-refresh-failure case.
- Settings unknown stat reads 'em dash, Longest' to screen readers (round 608); label could read 'Longest, not available yet' (needs new en key).
- Streak detail: Freezes read label first, Longest and Sessions read number first (wording).
- Strava connect button has no busy spinner. Try again on streak and Settings has no busy indicator while the read runs.

## Decisions
Calorie floor 1500 (1200 female). Custom goals per account. Deletion: Clerk first; 404 means deleted. Only src/lib/purchases/revenuecat.ts imports RevenueCat. No health or body values in analytics. Analytics off by default. AI consent per account. Legal links open lume.fit. Manual entries win over Health. Health read off by default. Unknown numbers show a dash, never zero. Body weight band 30 to 300 kg. Live AI only in row 20 and owner checks, 30 a day. Jev advisory only. English only (Isa, 25 Nov). Soak bug resets counter to 0. Clean soak rounds run no tests. Checkpoint rounds run full tsc and full Jest, no file changes. A red checkpoint keeps the soak counter at 0. Account switch uses inline useSyncExternalStore pattern, no shared helper. Link rows in SettingsList honour disabled. Prompts capped at 5 steps.
- Round 618: photo-capture.tsx fixed (keyed on queueSession, test first). Closed.
- Round 616: streak notice hidden while Try again reads is KEPT (option a).
- Round 617 and 619 'tests not run' flag: expected for read-only soak rounds.
- Round 619: soak file 5 quick-add.tsx read, no bug. Counter 1.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin. TZ Australia/Adelaide. Jest: --selectProjects before --ci; exact paths; zsh needs an array for several paths. Go needs -count=1 and LUME_TEST_DATABASE_URL on the command line (lume_test_local, localhost). New en-only keys go on ENGLISH_ONLY. Never toEqual on render nodes; compare booleans or counts. Keying a screen remounts it: re-look-up nodes after an account switch. Every file under assets/brand must be in BRAND_ASSETS.md with its SHA-256.

## Not fixed
Carbs floored at 0. Setting change during launch read can lose. addUnread replaces newer with older. Shared useApi: older read can land after newer. Training days never reach server. Whole-pound weights read back 0.1 lb off. Heavy user on low target: protein and fat exceed calories. Signed-out lume://food still opens its screen. Whether kg/lb preference resets on account switch: not checked. Thinking of leaving and Weekly summary share the calendar icon. label-scan.tsx photo across account switch: unchecked (soak file 6). Quick-add: emptying the number pad with Done shows 0 and keeps add disabled (not a bug, noted).

## Loop log
600 profile clean; 601 NotificationSettingsList clean; 602 profile first streak read dash (fixed); 603 notifications list waits for saved settings (fixed); 604 quiet hours row waits for load, SettingsList link rows honour disabled (fixed); 605 full render project clean; 606 row 41 parked BUILT with owner check pending; 607 prompt rejected (8 steps); 608 soak file 1: unknown streak screen reader label (fixed, counter 0); 609 soak file 2: profile restarts on account change, streak detail keeps numbers under notice (fixed, counter 0); 610 checkpoint: 1 failing test; 611 fix attempt not completed; 612 fixed stale restore row lookup (test only); 613 full checkpoint green; 614 gymStreak Try again tests added; 615 soak file 3 read only; 616 streak notice item closed (option a); 617 soak file 4 read only: photo-capture account bug, counter 0; 618 photo-capture fixed (test first), counter stays 0; 619 soak file 5 quick-add read only, no bug, counter 1; 620 checkpoint (pending).

## Soak
Counter 1 of 10. Log: loop/SOAK_READ_phase4.md. Next: round 620 checkpoint: full tsc and full Jest, no file changes. Then soak file 6 label-scan.tsx.