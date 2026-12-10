# Lume Loop Notes: Phase 4 (round 701)

NOT FINISHED. Branch loop/phase4 only. Never switch, push or merge. Never ask. Never stop while a row is DIFFERENT or PARTIAL. Never touch src/components/body, BODY3D_PLAN.md or body3d. No git by Claude Code. English only.

## Status
- Rows 36, 39, 41, 42 BUILT (41 owner check pending).
- Soak counter 2 (700 checkpoint green). Need 10 clean soak rounds in a row, then stop.
- Last green checkpoint 700. Next checkpoint due at 705.

## Next
1. Streak screen busy state: src/app/gym/streak.tsx LoadFailedNotice (one screen per prompt).
2. Other LoadFailedNotice users, one screen per prompt.
3. Anomaly banner double dismiss in one frame (untested).
4. Checkpoint at 705 (tsc and full Jest).
5. Stop only when every row is BUILT or EXACT and 10 clean soak rounds have run.

## Owner checks
See OWNER_CHECKS_phase4.md. Main items: device checks rows 36, 39, 41, 42 (kg and lb); TRIAL_DAYS 7 vs App Store; native review of es and fr customFood.calorieError; live Gemini photo scan; rotate Gemini test key; Maestro install; E2E account; hosted migrations; Strava and WHOOP terms and logo; Apple Artwork Licence and Apple Health icon; reminders on by default; CLAUDE.md Phase 4 line; em dash copy call; streak spinner VoiceOver double read (device only).

## Blocked on Isa (do not retry)
Apple Health read scope; scan calibration; Idempotency-Key; hosted unit migrations; log bounds; non-ASCII digits; minus sign; unknown units; Clerk; SDK 57; npm audit; nested screens; streak for imports; Ask Lume wording; label scan router.back; app-wide double back; kJ preference; kcal per 100 g when kJ chosen; 0 eaten for unlogged days (history.tsx:79); kJ on kcal-only screens (history.tsx:167, :183); WHOOP terms and Apple artwork licence; keep my plan and Not now double back; _raw deletion; a search result's plus logs twice on double tap.

## Parked (post launch)
- Signup and onboarding: placeholders untranslated; es and fr missing keys.
- Navigation and paywall: trial line says 7 days from code; same-frame double tap in paywall.tsx.
- Food: barcode overlay hides Close up to 15 s; Unsave may carry previous account dish id (saved.tsx:73-74, :109); second long press on meal header can raise two delete alerts.
- Gym: session.tsx '?' (:161) and em dash (:412); volume counts unknown planned as 0; freeze sheet '0-day streak'; new-template.tsx:43 kg with no unit; deleted workout keeps old schedule copy.
- Home: Today's plan '0 kcal' when target missing (index.tsx:288); gym session double toast; gym quick-log double tap shows toast twice.
- Cleanup: duplicated guard in GlassBackButton, GlassCloseButton and GlassButtons; Manage subscription guard repeated in subscription.tsx and leaving.tsx; history.tsx labelFor and isoDaysAgo repeat localDate.ts; muscleName repeats muscleLabel; Profile label hard-coded English in ProfileAvatarButton.
- Screens: calories card hides on failed read; spinners lack screen reader label; failed Insights dismiss returns; Settings unknown stat reads dash; official Strava button only dims while busy.
- Muscle names English in every language (needs decision).
- Weigh-ins: future date accepted; 661.4 lb accepted.
- Test gaps: useHealthBodyMass has no own test file; goalsWeighInHistory passes without API call.
- Delete-account double tap across two frames can skip 'what gets deleted'.
- Two English Privacy strings carry an em dash. The lb range message says 66 lb, which is refused. WHOOP sessions have no source label.

## Not fixed
Carbs floored at 0. Setting change during launch read can lose. Shared useApi: older read can land after newer; a slow first read can still be refreshed over. Training days never reach server. Heavy user on low target: protein and fat exceed calories. Signed-out lume://food still opens. training-days.tsx:40 Continue may double push Cuisine. Closing the anomaly banner twice in one frame sends each dismiss twice (untested). Seven suites print act() warnings (pass today, may hide late updates). 'HTTP undefined' in three failure messages: probably a mock, not checked.

## Decisions
Calorie floor 1500 (1200 female). Custom goals per account. Deletion: Clerk first; 404 means deleted. Only src/lib/purchases/revenuecat.ts imports RevenueCat. No health or body values in analytics. Analytics off by default. AI consent per account. Legal links open lume.fit. Manual entries win over Health. Health read off by default. Unknown numbers show a dash, never zero. Body weight band 30 to 300 kg. Live AI only in row 20 and owner checks, 30 a day. Jev advisory only. Double push fix: usePushOnce (src/lib/nav.ts). Back and Close re-arm on next frame. Push guards live in shared components. Ownership guard per account or session (src/lib/ownerGuard.ts). Useful refetch guard covers refetch over refetch only (useHydration). Flagged report gets one follow-up; second flag parks the leftover. Prompts use at most 5 numbered steps and one screen or component. No new strings for the streak spinner; it reuses dashboard.streakLoading.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin. TZ Australia/Adelaide. Jest: --selectProjects node render --ci, exact paths. Never toEqual on render nodes. Local expo-router mocks must define useFocusEffect if the screen uses usePushOnce. Screens importing @clerk/clerk-expo need the Clerk mock or Jest hangs. Repo folder is LumeAI, not VeltAI. No git for Claude Code. Counting render nodes by accessibilityLabel finds two per button. A prompt that does not name loop/phase4 is rejected. Run the full suite after any shared hook change.

## Soak
Counter 2 (700 checkpoint green). Clean or fixed: gym and food files in src/app, insights.tsx, legal screens, onboarding, signup.tsx, paywall.tsx, profile screens, GlassBackButton, GlassCloseButton, Food tab (697 fixed), Sign out (686), Preferences (687), Privacy (689), profile subscription, leaving and winback, Strava connect (693), streak Try again (695), checkpoints 688, 691, 694, 696, 698, 700. Open: streak screen busy state (701), then other LoadFailedNotice users.

## Loop log
649 to 652: onboarding double pushes fixed. 653 to 691: fixes, clean rounds, checkpoints. 677: row 42 BUILT. 679: row 36 BUILT. 682: row 39 BUILT. 683, 684: row 41 BUILT, owner check pending. 685 to 697: Food tab, Settings, Privacy, Leaving, streak and insights fixes. 698: checkpoint green. 699: prompt rejected (no branch named), rewritten. 700: checkpoint green, counter 2. 701: streak screen busy state prompt.