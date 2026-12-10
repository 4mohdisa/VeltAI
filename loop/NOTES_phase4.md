# Lume Loop Notes: Phase 4 (round 675)

NOT FINISHED. Branch loop/phase4 only. Never ask. Never stop while a row is DIFFERENT or PARTIAL. Never touch src/components/body, BODY3D_PLAN.md or body3d. No git by Claude Code. Prompts must name the branch rule (rejected once for omitting it).

## Status
- BUILT: 20 (owner check pending), 36, 39 (data only), 41 (owner check pending), 42.
- Rows 37 and 38: BODY3D_PLAN.md (branch body3d), not this loop.
- Row 31 soak counter: 0. Reset at 674. Last full checkpoint green: 668.

## Next
1. Round 675: checkpoint, full tsc and full Jest, no file changes (issued).
2. If green: soak tabs and Settings. Clean rounds count toward the soak.
3. Stop only when every row is BUILT or EXACT and the soak exit rule (10 clean rounds) is met.

## Owner checks (OWNER_CHECKS_phase4.md)
Device checks for rows 36, 39, 41, 42 (weigh-ins kg and lb). TRIAL_DAYS 7 against App Store. Native review of es and fr customFood.calorieError. Live Gemini photo scan on new default. Rotate Gemini test key. Maestro install. E2E account. Hosted migrations. Strava API Agreement. WHOOP logo zip and Apple Health artwork (row 41). Lines 269 to 271 overlap: merge once Isa acts. Reminders on by default. CLAUDE.md Phase 4 line: Isa to change to English only. Device check for two back taps in one frame (673).

## Blocked on Isa (do not retry)
Apple Health read scope; scan calibration; Idempotency-Key; hosted unit migrations; log bounds; non-ASCII digits; minus sign; unknown units; whole-gram chips; Clerk; SDK 57; npm audit; nested screens; streak for imports; Ask Lume wording; aiBrain consent push; label scan router.back; app-wide double back; continue double tap; saveScannedItem check; privacy AI switch; saved meals servings; unread queue; deep links; meal history back pill; privacy Back; food tab Retry; useEnergyRange week check; sex and target weight gate; week carbs and fibre per source; subscription Try again and restore lag; consent-date read; preferences dash wording; energy This week vs Training; useGymRange midnight; kcal per 100 g when kJ chosen; one-tap plus double tap; 66 lb lower bound; onboarding cuisine cap; calorie target card before targets; cuisine POST check; heavy user on low target; no way back to recommendation; signed-out links; 0 eaten for unlogged days (history.tsx:79); kJ on kcal-only screens (history.tsx:167, :183); meals today follows Food tab day; failed first streak read dash vs Gym numbers; calendar icon shared by Thinking of leaving and Weekly summary; 'day streak' caption under the dash; whether to guard Clerk calls in signup.tsx.

## Parked (post launch)
- Signup and onboarding: old code on different email; placeholders untranslated; 1024 px originals not in repo; es and fr missing keys.
- Navigation and paywall: onboarding or paywall over tabs; trial line says 7 days from code.
- Food and forms: double tap calls replace twice; barcode overlay hides Close up to 15 s; typed forms not checked; Unsave may carry previous account's dish id (saved.tsx:73-74, :109).
- Gym: session.tsx '?' (:161) and em dash (:412); volume counts unknown planned as 0; em dash in exercise-progress, log-session, celebration; freeze sheet '0-day streak'; useGymRange old range after midnight; new-template.tsx:43 weight with no unit shows kg; deleted workout keeps old schedule copy.
- Cleanup: wholeNumber in 3 screens; RecipesList and SavedMealsList; three Gemini clients; expo-router mocks; calendar header split(''); history.tsx labelFor and isoDaysAgo repeat localDate.ts; muscleName repeats muscleLabel; history indent; GlassBackButton and GlassCloseButton share one guard (hook candidate).
- Screens: calories card hides on failed read; net 0 shows +0; training re-read flashes skeleton; Summary gym week stale; Plan card '?? 0'; Goals Reset shows done; spinners have no screen reader label; Insights failed dismiss returns on next read.
- profile/index.tsx lines 96 and 99 call setState during render (derived state, left as is).
- Muscle names English in every language (needs decision).
- Weigh-ins: future date accepted; non lb read as kg; 661.4 lb accepted.
- Test gaps: onboardingTargetsMissingMeasurements lacks deriveTargets null guard test; goalsWeighInHistory passes without API call; useHealthBodyMass has no own test file; Settings streak later-refresh-failure case.
- Settings unknown stat reads 'em dash, Longest' to screen readers; streak detail reading order.
- Strava connect, streak Try again and Settings have no busy indicator while reading.
- signup.tsx Clerk calls and paywall.tsx retryPlans: same-frame double tap risk.
- delete-account.tsx: quick double tap across two frames on Continue can skip the 'what gets deleted' step. Typing DELETE still required.

## Not fixed
Carbs floored at 0. Setting change during launch read can lose. addUnread replaces newer with older. Shared useApi: older read can land after newer. Training days never reach server. Whole-pound weights read back 0.1 lb off. Heavy user on low target: protein and fat exceed calories. Signed-out lume://food still opens its screen. kg/lb preference reset on account switch: unchecked. label-scan.tsx may keep a captured photo across account switch: unchecked. My dishes Unsave across account switch: unchecked. training-days.tsx:40 Continue may double push Cuisine. signup.tsx Clerk calls rely on busy state. paywall.tsx retryPlans: no alive guard.

## Decisions
Calorie floor 1500 (1200 female). Custom goals per account. Deletion: Clerk first; 404 means deleted. Only src/lib/purchases/revenuecat.ts imports RevenueCat. No health or body values in analytics. Analytics off by default. AI consent per account. Legal links open lume.fit. Manual entries win over Health. Health read off by default. Unknown numbers show a dash, never zero. Body weight band 30 to 300 kg. Live AI only in row 20 and owner checks, 30 a day. Jev advisory only. English only (Isa, 25 Nov). Soak bug resets counter to 0, fixed test first. Clean soak rounds run the type check and the changed file's tests only. Checkpoint rounds run full tsc and full Jest, no file changes, not counted toward soak. Red checkpoint keeps counter at 0. Account switch uses inline useSyncExternalStore. Link rows in SettingsList honour disabled. Unknown figures go through figureText and isKnownFigure (en dash). Double push fix: usePushOnce from src/lib/nav.ts. A flagged report gets one follow-up round. Find check excludes ./.git and ./node_modules. Frame guard for back and close buttons is a pending ref with requestAnimationFrame, not focus re-arm (673, 674).

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin. TZ Australia/Adelaide. Jest: --selectProjects node render --ci; exact paths. Never toEqual on render nodes. Keying a screen remounts it. Local expo-router mocks must define useFocusEffect if the screen uses usePushOnce. Screens importing @clerk/clerk-expo need the Clerk mock, or Jest hangs. Targets tests need a SafeAreaProvider wrapper. No git for Claude Code: check changed files with a /tmp marker and find -newer, skipping ./.git and node_modules. Rest-day label is 'rest day'.

## Soak
Counter 0. Log: loop/SOAK_READ_phase4.md (append only). Done and clean or fixed: all gym and food files in src/app, insights.tsx, legal screens, onboarding (all screens), signup.tsx, paywall.tsx, profile/about.tsx, profile/index.tsx, profile/account.tsx, profile/delete-account.tsx (672 fixed), GlassBackButton (673 fixed), GlassCloseButton (674 fixed). Open: tabs and settings.

## Loop log
649 to 652: onboarding double pushes fixed, counter reset. 653: checkpoint red (mock), fixed 654. 655, 658, 661, 664, 666, 668: checkpoints green. 656, 657, 659, 660, 662, 665, 667: fixes, counter reset. 663: paywall.tsx clean. 669 to 671: about, index, account clean. 672: delete-account Cancel double back fixed, counter reset. 673: GlassBackButton double back fixed, counter reset. 674: GlassCloseButton double back fixed, counter reset. 675: checkpoint issued (full tsc and Jest, no file changes), prompt rewritten with branch rule.