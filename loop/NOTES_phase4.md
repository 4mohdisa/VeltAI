# Lume Loop Notes: Phase 4 (round 713)

NOT FINISHED until every row is BUILT or EXACT and 10 clean soak rounds run in a row. Branch loop/phase4 only. No git by Claude Code. English only. Never touch src/components/body, BODY3D_PLAN.md or body3d.

## Status
- Rows 36, 39, 41, 42 BUILT (41 owner check pending). No row DIFFERENT or PARTIAL.
- Checkpoint 712 RED: hydrationErrorScreens.test.ts failed (conditional message pattern). Not green.
- Soak counter 1 (round 709). Rounds 710 and 711 clean by exact path; they count once a checkpoint is green.

## Next
1. Round 713 (running): widen the pattern in hydrationErrorScreens.test.ts, run that file, then full checkpoint (tsc and full Jest).
2. Round 714: Gym tab schedule card busy state (MyScheduleCard.tsx), only if 713 is green.
3. Soak: each clean round adds 1. Need 10 in a row.

## Owner checks
See OWNER_CHECKS_phase4.md. Main: device checks rows 36, 39, 41, 42 (kg and lb); TRIAL_DAYS 7 vs App Store; native review of es and fr customFood.calorieError and dashboard.energyLoading; live Gemini photo scan; rotate Gemini test key; Maestro install; E2E account; hosted migrations; Strava and WHOOP terms and logo; Apple Artwork Licence and Apple Health icon; reminders on by default; CLAUDE.md Phase 4 line; em dash copy call; streak spinner VoiceOver double read (device only).

## Blocked on Isa (do not retry)
Apple Health read scope; scan calibration; Idempotency-Key; hosted unit migrations; log bounds; non-ASCII digits; minus sign; unknown units; Clerk; SDK 57; npm audit; nested screens; streak for imports; Ask Lume wording; label scan router.back; app-wide double back; kJ preference; kcal per 100 g when kJ chosen; 0 eaten for unlogged days (history.tsx:79); kJ on kcal-only screens (history.tsx:167, :183); WHOOP terms and Apple artwork licence; Keep my plan and Not now double back; _raw deletion; search result plus logs twice on double tap.

## Parked (post launch)
- Signup and onboarding: placeholders untranslated; es and fr missing keys.
- Navigation and paywall: trial line says 7 days from code; same-frame double tap in paywall.tsx.
- Food: barcode overlay hides Close up to 15 s; Unsave may carry previous dish id (saved.tsx:73-74, :109); second long press on meal header can raise two delete alerts.
- Gym: session.tsx '?' (:161) and em dash (:412); volume counts unknown planned as 0; freeze sheet '0-day streak'; new-template.tsx:43 kg with no unit; deleted workout keeps old schedule copy; streak notice 'Loading your streak' vs failed text; TodayCard and logged card spinner labels show failed text (need loading copy in en, es, fr).
- Summary tab: Macros and gym card spinners keep failed text (copy call for Isa).
- Home: Today's plan '0 kcal' when target missing (index.tsx:288); gym double toast; quick-log double tap toast twice.
- Cleanup: duplicated guard in GlassBackButton, GlassCloseButton, GlassButtons; Manage subscription guard repeated in subscription.tsx and leaving.tsx; history.tsx labelFor and isoDaysAgo repeat localDate.ts; muscleName repeats muscleLabel; Profile label hard-coded English; muscle chart and patterns card share a failed-read check (move to shared patterns hook if a third user appears).
- Screens: calories card hides on failed read; spinners lack screen reader label; failed Insights dismiss returns; Settings unknown stat reads dash; official Strava button only dims while busy.
- TodayCard: if the account changes while the logged card is mounted, its 'read landed' flag is not reset (path untested).
- Anomaly dismiss in aiBrain.ts sends again if called twice for one id.
- Muscle names English in every language (needs decision).
- Weigh-ins: future date accepted; 661.4 lb accepted.
- Test gaps: useHealthBodyMass has no own test file; goalsWeighInHistory passes without API call.
- Delete-account double tap across two frames can skip 'what gets deleted'.
- Two English Privacy strings carry an em dash. lb range message says 66 lb, which is refused. WHOOP sessions have no source label.
- LoadFailedNotice busy state: remaining uses are Gym tab schedule notice (round 714) and some save or send retries.
- Conditional-message notices (Gym tab, streak, Energy, Settings, Summary) are checked by the widened pattern from round 713; any new form needs its own check.

## Not fixed
Carbs floored at 0. Setting change during launch read can lose. Shared useApi: older read can land after newer; a slow first read can still be refreshed over. Training days never reach server. Heavy user on low target: protein and fat exceed calories. Signed-out lume://food still opens. training-days.tsx:40 Continue may double push Cuisine. Seven suites print act() warnings (pass today). 'HTTP undefined' in three failure messages: probably a mock, not checked. VoiceOver may read streak spinner text twice (device only).

## Decisions
Calorie floor 1500 (1200 female). Custom goals per account. Deletion: Clerk first; 404 means deleted. Only src/lib/purchases/revenuecat.ts imports RevenueCat. No health or body values in analytics. Analytics off by default. AI consent per account. Legal links open lume.fit. Manual entries win over Health. Health read off by default. Unknown numbers show a dash, never zero. Body weight band 30 to 300 kg. Live AI only in row 20 and owner checks, 30 a day. Jev advisory only. Double push fix: usePushOnce (src/lib/nav.ts). Back and Close re-arm on next frame. Push guards live in shared components. Ownership guard per account or session (src/lib/ownerGuard.ts). Useful refetch guard covers refetch over refetch only (useHydration). Flagged report gets one follow-up; second flag parks the leftover. Prompts use one component or one screen per round, at most 5 numbered steps. Streak spinner reuses dashboard.streakLoading; Try again is hidden, not disabled, while the read runs. Summary tab and Gym tab busy notices follow the same rule. Checkpoints do not add to the soak counter. Round 712 red: fixed in the test pattern, not the screen.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin. TZ Australia/Adelaide. Jest: --selectProjects node render --ci, exact paths. Never toEqual on render nodes. Local expo-router mocks must define useFocusEffect if the screen uses usePushOnce. Screens importing @clerk/clerk-expo need the Clerk mock or Jest hangs. Repo folder is LumeAI, not VeltAI. No git for Claude Code; read .git/HEAD. Counting render nodes by accessibilityLabel finds two per button. Run the full suite after any shared hook change. Run every suite the changed component touches before calling a round clean. Source-text tests (reading files as text) do not run in a mounted-screen check; run them after any copy or message change.

## Soak
Counter 1. Clean or fixed: gym and food files in src/app, insights.tsx, legal screens, onboarding, signup.tsx, paywall.tsx, profile screens, GlassBackButton, GlassCloseButton, Food tab (697), Sign out (686), Preferences (687), Privacy (689), subscription, leaving, winback, Strava connect (693), streak Try again (695), streak busy (701), anomaly double dismiss (703), Energy busy (704), Gym tab notice busy (706), Summary tab busy (707), TodayCard busy (709), MuscleChart busy (710), GymPatternsCard busy (711). Checkpoints 688, 691, 694, 696, 698, 700, 702, 705 green; 712 RED (fix in 713); 713 pending.

## Loop log
649 to 652: onboarding double pushes fixed. 653 to 691: fixes, clean rounds, checkpoints. 677: row 42 BUILT. 679: row 36 BUILT. 682: row 39 BUILT. 683, 684: row 41 BUILT, owner check pending. 685 to 697: Food tab, Settings, Privacy, Leaving, streak and insights fixes. 698, 700, 702, 705: checkpoints green. 703 to 707: anomaly, Energy, Gym tab and Summary tab busy states. 708: TodayCard busy (flagged). 709: follow-up clean. 710: MuscleChart busy. 711: GymPatternsCard busy. 712: full checkpoint RED (hydrationErrorScreens pattern, conditional messages). 713: fix pattern, file test, full checkpoint (running).