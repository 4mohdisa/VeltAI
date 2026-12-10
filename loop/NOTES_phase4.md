# Lume Loop Notes: Phase 4 (round 684)

NOT FINISHED. Branch loop/phase4 only. Never ask. Never stop while a row is DIFFERENT or PARTIAL. Never touch src/components/body, BODY3D_PLAN.md or body3d. No git by Claude Code. Max 5 numbered steps per prompt. Prompts must name loop/phase4 and forbid switching, pushing and git.

## Status
- Reopened 8 Dec (Isa): rows 42, 36, 39, 41.
- Row 42 BUILT (677). Row 36 BUILT (679). Row 39 BUILT (682).
- Row 41 BUILT with owner check pending (WHOOP logo zip, Apple Health artwork), set in round 684 once the checkpoint passes.
- Rows 37 and 38: BODY3D_PLAN.md (branch body3d), not this loop.
- Row 20 BUILT (owner check pending). Row 31 soak counter 0.
- Last green checkpoint 675: tsc 0 errors, Jest 773 suites, 6,251 tests. Rounds 676 to 683 need the checkpoint in round 684.

## Next
1. Round 684: checkpoint (tsc and full Jest), close row 41, fix OWNER_CHECKS lines 269 to 271.
2. Then soak Food tab (src/app/(tabs)/food.tsx), then Settings and sub screens.
3. Stop only when every row is BUILT or EXACT and 10 clean soak rounds are met.

## Owner checks (OWNER_CHECKS_phase4.md)
Device checks rows 36, 39, 41, 42 (kg and lb weigh-ins). TRIAL_DAYS 7 vs App Store. Native review of es and fr customFood.calorieError. Live Gemini photo scan on new default. Rotate Gemini test key. Maestro install. E2E account. Hosted migrations. Strava API Agreement. WHOOP Terms and logo zip. Apple Developer Artwork License and Apple Health icon. Reminders on by default. CLAUDE.md Phase 4 line: Isa to change to English only. Device check for two back taps in one frame. Row 42: confirm Add your measurements opens onboarding measurements; approve en wording of three unknown-figure hints. Row 36: decide whether to delete git-ignored assets/onboarding/_raw (trim script reads it). Row 39: lb range copy '66 to 661 lb' needs Isa's wording call.

## Blocked on Isa (do not retry)
Apple Health read scope; scan calibration; Idempotency-Key; hosted unit migrations; log bounds; non-ASCII digits; minus sign; unknown units; whole-gram chips; Clerk; SDK 57; npm audit; nested screens; streak for imports; Ask Lume wording; aiBrain consent push; label scan router.back; app-wide double back; continue double tap; saveScannedItem check; privacy AI switch; saved meals servings; unread queue; deep links; meal history back pill; privacy Back; food tab Retry; useEnergyRange week check; sex and target weight gate; week carbs and fibre per source; subscription Try again and restore lag; consent-date read; preferences dash wording; energy This week vs Training; useGymRange midnight; kcal per 100 g when kJ chosen; one-tap plus double tap; 66 lb lower bound; onboarding cuisine cap; calorie target card before targets; cuisine POST check; heavy user on low target; no way back to recommendation; signed-out links; 0 eaten for unlogged days (history.tsx:79); kJ on kcal-only screens (history.tsx:167, :183); meals today follows Food tab day; failed first streak read dash vs Gym numbers; calendar icon shared by Thinking of leaving and Weekly summary; 'day streak' caption under the dash; guard Clerk calls in signup.tsx; WHOOP terms and Apple artwork licence; kJ preference.

## Parked (post launch)
- Signup and onboarding: old code on different email; placeholders untranslated; 1024 px originals not in repo; es and fr missing keys.
- Navigation and paywall: onboarding or paywall over tabs; trial line says 7 days from code; same-frame double tap in signup.tsx and paywall.tsx.
- Food and forms: barcode overlay hides Close up to 15 s; typed forms not checked; Unsave may carry previous account's dish id (saved.tsx:73-74, :109).
- Gym: session.tsx '?' (:161) and em dash (:412); volume counts unknown planned as 0; em dashes in exercise-progress, log-session, celebration, new-template.tsx:40-41; freeze sheet '0-day streak'; useGymRange old range after midnight; new-template.tsx:43 weight with no unit shows kg; deleted workout keeps old schedule copy; WHOOP-imported sessions have no source label.
- Home: Today's plan '0 kcal' when target missing (index.tsx:288); Log gym session double toast.
- Brand: WHOOP card shows drawn glyph until the real logo arrives (Apple Health uses neutral link icon; match decision for Isa).
- Cleanup: wholeNumber in 3 screens; RecipesList and SavedMealsList; three Gemini clients; expo-router mocks; calendar header split(''); history.tsx labelFor and isoDaysAgo repeat localDate.ts; muscleName repeats muscleLabel; history indent; GlassBackButton, GlassCloseButton and GlassButtons share one guard (hook candidate); toWeighIn and bodyWeightPoints use 0.45359237 vs server 0.453592.
- Screens: calories card hides on failed read; net 0 shows +0; training re-read flashes skeleton; Summary gym week stale; Plan card '?? 0'; Goals Reset shows done; spinners no screen reader label; Insights failed dismiss returns on next read; Profile label hard-coded English; profile/index.tsx lines 96 and 99 set state during render (left as is).
- Muscle names English in every language (needs decision).
- Weigh-ins: future date accepted; non lb read as kg; 661.4 lb accepted; WeighInHistory lists stored rows outside band (old local data only).
- Test gaps: onboardingTargetsMissingMeasurements lacks deriveTargets null guard test; goalsWeighInHistory passes without API call; useHealthBodyMass no own test file; Settings streak later-refresh-failure case.
- Settings unknown stat reads 'em dash, Longest' to screen readers; streak detail reading order.
- Strava connect, streak Try again and Settings no busy indicator while reading.
- delete-account.tsx: quick double tap across two frames on Continue can skip 'what gets deleted'.

## Not fixed
Carbs floored at 0. Setting change during launch read can lose. addUnread replaces newer with older. Shared useApi: older read can land after newer. Training days never reach server. Whole-pound weights read back 0.1 lb off. Heavy user on low target: protein and fat exceed calories. Signed-out lume://food still opens its screen. kg/lb preference reset on account switch: unchecked. label-scan.tsx may keep a captured photo across account switch: unchecked. My dishes Unsave across account switch: unchecked. training-days.tsx:40 Continue may double push Cuisine.

## Decisions
Calorie floor 1500 (1200 female). Custom goals per account. Deletion: Clerk first; 404 means deleted. Only src/lib/purchases/revenuecat.ts imports RevenueCat. No health or body values in analytics. Analytics off by default. AI consent per account. Legal links open lume.fit. Manual entries win over Health. Health read off by default. Unknown numbers show a dash, never zero. Body weight band 30 to 300 kg. Live AI only in row 20 and owner checks, 30 a day. Jev advisory only. English only (Isa, 25 Nov). Double push fix: usePushOnce from src/lib/nav.ts. A flagged report gets one follow-up round. Find check excludes ./.git and ./node_modules. One component or one data area per prompt. Back and Close re-arm on next frame, not on focus. Push guards live in shared components. Row 41: WHOOP and Apple Health downloads are owner steps, so the row is BUILT with owner check pending (round 684).

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin. TZ Australia/Adelaide. Jest: --selectProjects node render --ci; exact paths. Never toEqual on render nodes. Local expo-router mocks must define useFocusEffect if the screen uses usePushOnce. Screens importing @clerk/clerk-expo need the Clerk mock, or Jest hangs. Targets tests need a SafeAreaProvider wrapper. No git for Claude Code: use a /tmp marker and find -newer, skipping ./.git and node_modules. Restoring a file after a mutation check makes find -newer list it.

## Soak
Counter 0. Log: loop/SOAK_READ_phase4.md (append only). Clean or fixed: gym and food files in src/app, insights.tsx, legal screens, onboarding (all), signup.tsx, paywall.tsx, profile screens, GlassBackButton, GlassCloseButton. Open: tabs (Food next), Settings.

## Loop log
649 to 652: onboarding double pushes fixed. 653: checkpoint red (mock), fixed 654. 655, 658, 661, 664, 666, 668, 675: checkpoints green. 656, 657, 659, 660, 662, 665, 667, 672 to 674, 676: fixes, counter reset. 663, 669 to 671: clean. 677: row 42 audit, BUILT. 678, 680, 681: prompts rejected (rules). 679: row 36 BUILT. 682: row 39 BUILT. 683: row 41 report, items 1 to 4 parked for WHOOP and Apple Health; flagged for no checkpoint. 684: checkpoint and row 41 close.