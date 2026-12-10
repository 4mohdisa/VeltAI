# Lume Loop Notes: Phase 4 (round 690)

NOT FINISHED. Branch loop/phase4 only. Never ask. Never stop while a row is DIFFERENT or PARTIAL. Never touch src/components/body, BODY3D_PLAN.md or body3d. No git by Claude Code.

## Status
- BUILT per notes: 42 (677), 36 (679), 39 (682), 41 (683, owner check pending).
- Round 690 verifies PHASE4_ROWS.md statuses first (handover 679 said 39 and 41 PARTIAL; later notes say BUILT).
- Soak counter 0 (reset by 689 privacy fix). Log: loop/SOAK_READ_phase4.md.
- Last full checkpoint 688 green (tsc 0 errors, Jest 775 suites, 6,308 tests).
- Full checkpoint due after 5 soak rounds that change code. Count 1 of 5 (689).

## Next
1. Round 690: soak the subscription screens (subscription.tsx and siblings).
2. Then the Settings screens not yet soaked.
3. Full checkpoint after 5 changed soak rounds.
4. Stop only when every row is BUILT or EXACT and 10 clean soak rounds have run.

## Owner checks (OWNER_CHECKS_phase4.md)
Rows 36, 39, 41, 42 device checks (kg and lb). TRIAL_DAYS 7 vs App Store. Native review of es and fr customFood.calorieError. Live Gemini photo scan. Rotate Gemini test key. Maestro install. E2E account. Hosted migrations. Strava and WHOOP terms and logo. Apple Artwork Licence and Apple Health icon. Reminders on by default. CLAUDE.md Phase 4 line. Two back taps in one frame on device. Row 42 hint wording. Row 36 _raw assets. Row 39 lb range copy. Privacy: settings.analyticsFooter and settings.privacyDetails.aiTurnOffFailed carry an em dash (copy call).

## Blocked on Isa (do not retry)
Apple Health read scope; scan calibration; Idempotency-Key; hosted unit migrations; log bounds; non-ASCII digits; minus sign; unknown units; whole-gram chips; Clerk; SDK 57; npm audit; nested screens; streak for imports; Ask Lume wording; aiBrain consent push; label scan router.back; app-wide double back; continue double tap; saveScannedItem check; privacy AI switch on failed read; privacy Back; privacy consent-date read; saved meals servings; unread queue; deep links; meal history back pill; food tab Retry; useEnergyRange week check; sex and target weight gate; week carbs and fibre per source; subscription Try again and restore lag; preferences dash wording; energy This week vs Training; useGymRange midnight; kcal per 100 g when kJ chosen; one-tap plus double tap; 66 lb lower bound; onboarding cuisine cap; calorie target card before targets; cuisine POST check; heavy user on low target; no way back to recommendation; signed-out links; 0 eaten for unlogged days (history.tsx:79); kJ on kcal-only screens (history.tsx:167, :183); meals today follows Food tab day; failed first streak read dash; day streak caption; guard Clerk calls in signup.tsx; WHOOP terms and Apple artwork licence; kJ preference; search result plus double tap logs twice.

## Parked (post launch)
- Signup and onboarding: old code on a different email; placeholders untranslated; 1024 px originals not in repo; es and fr missing keys.
- Navigation and paywall: onboarding or paywall over tabs; trial line says 7 days from code; same-frame double tap in paywall.tsx.
- Privacy: consent notice Try again does not cancel the earlier read (both reads agree).
- Preferences: diet or cuisine chip and Save in one frame drops the last tap.
- Food: barcode overlay hides Close up to 15 s; typed forms unchecked; Unsave may carry previous account dish id (saved.tsx:73-74, :109); feedback timer restarts on re-render; second long press on meal header can raise two delete alerts.
- Gym: session.tsx '?' (:161) and em dash (:412); volume counts unknown planned as 0; em dashes in exercise-progress, log-session, celebration, new-template.tsx:40-41; freeze sheet '0-day streak'; useGymRange old range after midnight; new-template.tsx:43 weight with no unit shows kg; deleted workout keeps old schedule copy; WHOOP sessions no source label; gym quick-log double tap toast shows twice.
- Home: Today's plan '0 kcal' when target missing (index.tsx:288); gym session double toast.
- Brand: WHOOP card shows drawn glyph until real logo.
- Cleanup: wholeNumber in 3 screens; RecipesList and SavedMealsList; three Gemini clients; expo-router mocks; calendar header split(''); history.tsx labelFor and isoDaysAgo repeat localDate.ts; muscleName repeats muscleLabel; history indent; GlassBackButton, GlassCloseButton and GlassButtons share one guard; toWeighIn and bodyWeightPoints use 0.45359237 vs server 0.453592.
- Screens: calories card hides on failed read; net 0 shows +0; training re-read flashes skeleton; Summary gym week stale; Plan card '?? 0'; Goals Reset shows done; spinners lack screen reader label; failed Insights dismiss returns; Profile label hard-coded English; profile/index.tsx lines 96 and 99 set state during render (left).
- Muscle names English in every language (needs decision).
- Weigh-ins: future date accepted; non lb read as kg; 661.4 lb accepted.
- Test gaps: onboardingTargetsMissingMeasurements deriveTargets null guard; goalsWeighInHistory passes without API call; useHealthBodyMass has no own test file; Settings streak later refresh failure.
- Settings: unknown stat reads dash, Longest read to screen readers; streak detail reading order; Strava connect, streak Try again and Settings busy indicator; delete-account quick double tap across two frames can skip 'what gets deleted'; Apple Health switch asks permission twice on quick taps.

## Not fixed
Carbs floored at 0. Setting change during launch read can lose. addUnread replaces newer with older. Shared useApi: older read can land after newer. Training days never reach server. Whole-pound weights read back 0.1 lb off. Heavy user on low target: protein and fat exceed calories. Signed-out lume://food still opens. kg/lb preference reset on account switch: unchecked. label-scan.tsx may keep a photo across account switch: unchecked. My dishes Unsave across account switch: unchecked. training-days.tsx:40 Continue may double push Cuisine.

## Decisions
Calorie floor 1500 (1200 female). Custom goals per account. Deletion: Clerk first; 404 means deleted. Only src/lib/purchases/revenuecat.ts imports RevenueCat. No health or body values in analytics. Analytics off by default. AI consent per account. Legal links open lume.fit. Manual entries win over Health. Health read off by default. Unknown numbers show a dash, never zero. Body weight band 30 to 300 kg. Live AI only in row 20 and owner checks, 30 a day. Jev advisory only. English only (Isa, 25 Nov). Double push fix: usePushOnce (src/lib/nav.ts). Flagged report gets one follow-up; second flag parks the leftover. Back and Close re-arm on next frame. Push guards live in shared components.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin. TZ Australia/Adelaide. Jest: --selectProjects node render --ci, exact paths. Never toEqual on render nodes. Local expo-router mocks must define useFocusEffect if the screen uses usePushOnce. Screens importing @clerk/clerk-expo need the Clerk mock or Jest hangs. Targets tests need a SafeAreaProvider. No git for Claude Code: use a /tmp marker and find -newer, skipping ./.git and node_modules.

## Soak
Counter 0. Clean or fixed: gym and food files in src/app, insights.tsx, legal screens, onboarding, signup.tsx, paywall.tsx, profile screens, GlassBackButton, GlassCloseButton, Food tab (685), Sign out (686), Preferences (687), checkpoint 688, Privacy (689, one-flip guard on AI switch). Open: subscription screens, other Settings screens.

## Loop log
649 to 652: onboarding double pushes fixed. 653: checkpoint red (mock), fixed 654. 655, 658, 661, 664, 666, 668, 675, 684, 687, 688: checkpoints green. 656, 657, 659, 660, 662, 665, 667, 672 to 674, 676: fixes. 663, 669 to 671: clean. 677: row 42 BUILT. 679: row 36 BUILT. 682: row 39 BUILT. 683, 684: row 41 BUILT, owner check pending. 685: Food tab soak, 2 fixes. 686: Sign out double tap fixed. 687: Preferences clean. 688: checkpoint, no changes. 689: Privacy soak, one fix. 690: status check and subscription soak.