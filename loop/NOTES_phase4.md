# Lume Loop Notes: Phase 4 (round 691)

NOT FINISHED. Branch loop/phase4 only. Never ask. Never stop while a row is DIFFERENT or PARTIAL. Never touch src/components/body, BODY3D_PLAN.md or body3d. No git by Claude Code.

## Status
- Rows 36, 39, 41, 42 BUILT (41 owner check pending).
- Soak counter 0 (reset by 690 Leaving fix). Last green checkpoint 688.
- Round 691: full checkpoint (tsc, full Jest). Result appended to loop/SOAK_READ_phase4.md.

## Next
1. Round 691 checkpoint. Fix if red.
2. Soak remaining Settings screens: Strava connect, streak Try again, Settings busy indicator.
3. Stop only when every row is BUILT or EXACT and 10 clean soak rounds have run.

## Owner checks (OWNER_CHECKS_phase4.md)
Rows 36, 39, 41, 42 device checks (kg and lb); TRIAL_DAYS 7 vs App Store; native review of es and fr customFood.calorieError; live Gemini photo scan; rotate Gemini test key; Maestro install; E2E account; hosted migrations; Strava and WHOOP terms and logo; Apple Artwork Licence and Apple Health icon; reminders on by default; CLAUDE.md Phase 4 line; two back taps in one frame on device; row 42 hint wording; row 36 _raw assets; row 39 lb range copy; em dash copy call (settings.analyticsFooter, settings.privacyDetails.aiTurnOffFailed).

## Blocked on Isa (do not retry)
Apple Health read scope; scan calibration; Idempotency-Key; hosted unit migrations; log bounds; non-ASCII digits; minus sign; unknown units; whole-gram chips; Clerk; SDK 57; npm audit; nested screens; streak for imports; Ask Lume wording; aiBrain consent push; label scan router.back; app-wide double back; continue double tap; saveScannedItem check; privacy items (AI switch on failed read, Back, consent-date read); saved meals servings; unread queue; deep links; meal history back pill; food tab Retry; useEnergyRange week check; sex and target weight gate; week carbs and fibre per source; subscription Try again and restore lag; preferences dash wording; energy This week vs Training; useGymRange midnight; kcal per 100 g when kJ chosen; one-tap plus double tap; 66 lb lower bound; onboarding cuisine cap; calorie target card before targets; cuisine POST check; heavy user on low target; no way back to recommendation; signed-out links; 0 eaten for unlogged days (history.tsx:79); kJ on kcal-only screens (history.tsx:167, :183); meals today follows Food tab day; failed first streak read dash; day streak caption; guard Clerk calls in signup.tsx; WHOOP terms and Apple artwork licence; kJ preference; search result plus double tap; keep my plan on Leaving and Not now on Win back double back.

## Parked (post launch)
- Signup and onboarding: old code on a different email; placeholders untranslated; 1024 px originals not in repo; es and fr missing keys.
- Navigation and paywall: onboarding or paywall over tabs; trial line says 7 days from code; same-frame double tap in paywall.tsx.
- Privacy: consent notice Try again does not cancel the earlier read.
- Preferences: diet or cuisine chip and Save in one frame drops the last tap.
- Food: barcode overlay hides Close up to 15 s; typed forms unchecked; Unsave may carry previous account dish id (saved.tsx:73-74, :109); feedback timer restarts on re-render; second long press on meal header can raise two delete alerts.
- Gym: session.tsx '?' (:161) and em dash (:412); volume counts unknown planned as 0; em dashes in exercise-progress, log-session, celebration, new-template.tsx:40-41; freeze sheet '0-day streak'; useGymRange old range after midnight; new-template.tsx:43 weight with no unit shows kg; deleted workout keeps old schedule copy; WHOOP sessions no source label; gym quick-log double tap toast shows twice.
- Home: Today's plan '0 kcal' when target missing (index.tsx:288); gym session double toast.
- Brand: WHOOP card shows drawn glyph until real logo.
- Cleanup: wholeNumber in 3 screens; RecipesList and SavedMealsList; three Gemini clients; expo-router mocks; calendar header split(''); history.tsx labelFor and isoDaysAgo repeat localDate.ts; muscleName repeats muscleLabel; history indent; GlassBackButton, GlassCloseButton and GlassButtons share one guard; Manage subscription guard repeated in subscription.tsx and leaving.tsx (one shared hook); toWeighIn and bodyWeightPoints use 0.45359237 vs server 0.453592.
- Screens: calories card hides on failed read; net 0 shows +0; training re-read flashes skeleton; Summary gym week stale; Plan card '?? 0'; Goals Reset shows done; spinners lack screen reader label; failed Insights dismiss returns; Profile label hard-coded English; profile/index.tsx lines 96 and 99 set state during render (left).
- Muscle names English in every language (needs decision).
- Weigh-ins: future date accepted; non lb read as kg; 661.4 lb accepted.
- Test gaps: onboardingTargetsMissingMeasurements deriveTargets null guard; goalsWeighInHistory passes without API call; useHealthBodyMass has no own test file; Settings streak later refresh failure.
- Settings: unknown stat reads dash, Longest read to screen readers; streak detail reading order; Strava connect, streak Try again and Settings busy indicator; delete-account quick double tap across two frames can skip 'what gets deleted'; Apple Health switch asks permission twice on quick taps.

## Not fixed
Carbs floored at 0. Setting change during launch read can lose. addUnread replaces newer with older. Shared useApi: older read can land after newer. Training days never reach server. Whole-pound weights read back 0.1 lb off. Heavy user on low target: protein and fat exceed calories. Signed-out lume://food still opens. kg/lb preference reset on account switch: unchecked. label-scan.tsx may keep a photo across account switch: unchecked. My dishes Unsave across account switch: unchecked. training-days.tsx:40 Continue may double push Cuisine.

## Decisions
Calorie floor 1500 (1200 female). Custom goals per account. Deletion: Clerk first; 404 means deleted. Only src/lib/purchases/revenuecat.ts imports RevenueCat. No health or body values in analytics. Analytics off by default. AI consent per account. Legal links open lume.fit. Manual entries win over Health. Health read off by default. Unknown numbers show a dash, never zero. Body weight band 30 to 300 kg. Live AI only in row 20 and owner checks, 30 a day. Jev advisory only. English only (Isa, 25 Nov). Double push fix: usePushOnce (src/lib/nav.ts). Flagged report gets one follow-up; second flag parks the leftover. Back and Close re-arm on next frame. Push guards live in shared components. Prompts use at most 5 numbered steps (loop limit).

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin. TZ Australia/Adelaide. Jest: --selectProjects node render --ci, exact paths. Never toEqual on render nodes. Local expo-router mocks must define useFocusEffect if the screen uses usePushOnce. Screens importing @clerk/clerk-expo need the Clerk mock or Jest hangs. Targets tests need a SafeAreaProvider. No git for Claude Code: use a /tmp marker and find -newer, skipping ./.git and node_modules.

## Soak
Counter 0. Clean or fixed: gym and food files in src/app, insights.tsx, legal screens, onboarding, signup.tsx, paywall.tsx, profile screens, GlassBackButton, GlassCloseButton, Food tab (685), Sign out (686), Preferences (687), checkpoint 688, Privacy (689), profile subscription, leaving and winback (690). Open: Strava connect, streak Try again, Settings busy indicator.

## Loop log
649 to 652: onboarding double pushes fixed. 653 to 691: fixes, clean rounds and checkpoints (688 green). 677: row 42 BUILT. 679: row 36 BUILT. 682: row 39 BUILT. 683, 684: row 41 BUILT, owner check pending. 690: Leaving Manage subscription double tap fixed. 691: checkpoint.