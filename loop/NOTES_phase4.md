# Lume Loop Notes: Phase 4 (round 719)

NOT FINISHED until every row is BUILT or EXACT and 10 clean soak rounds run in a row. Branch loop/phase4 only. No git by Claude Code. English only. Never touch src/components/body, BODY3D_PLAN.md or body3d.

## Status
- Rows 36, 39, 41, 42 BUILT (41 owner check pending). No row DIFFERENT or PARTIAL.
- Checkpoint 713 GREEN: 777 of 777 suites, 6,328 tests, tsc 0 errors.
- Round 718 clean (hydrationErrorScreens header comment). Soak counter 5.
- Round 719 running: add gym/history and gym/freeze to hydrationErrorScreens.test.ts.

## Next
1. Round 719 result: clean makes the counter 6. Check SOAK_READ_phase4.md has a line for 719.
2. If 719 is red because of a real copy problem, do not fix it in soak. Record it, reset the counter, and decide the fix in a separate round.
3. Round 720 candidates: grep render tests for act(() => handler()) without braces; CaloriesCard act() warnings in Food tab suites.
4. Soak: each clean round adds 1. Need 10 in a row. A red checkpoint resets to 0.

## Owner checks
See OWNER_CHECKS_phase4.md. Main: device checks rows 36, 39, 41, 42 (kg and lb); TRIAL_DAYS 7 vs App Store; native review of es and fr customFood.calorieError and dashboard.energyLoading; live Gemini photo scan; rotate Gemini test key; Maestro install; E2E account; hosted migrations; Strava and WHOOP terms and logo; Apple Artwork Licence and Apple Health icon; reminders on by default; CLAUDE.md Phase 4 line; em dash copy call; streak spinner VoiceOver double read (device only).

## Blocked on Isa (do not retry)
Apple Health read scope; scan calibration; Idempotency-Key; hosted unit migrations; log bounds; non-ASCII digits; minus sign; unknown units; Clerk; SDK 57; npm audit; nested screens; streak for imports; Ask Lume wording; label scan router.back; app-wide double back; kJ preference; kcal per 100 g when kJ chosen; 0 eaten for unlogged days (history.tsx:79); kJ on kcal-only screens (history.tsx:167, :183); WHOOP terms and Apple artwork licence; Keep my plan and Not now double back; _raw deletion; search result plus logs twice on double tap.

## Parked (post launch)
- Signup and onboarding: placeholders untranslated; es and fr missing keys.
- Navigation and paywall: trial line says 7 days from code; same-frame double tap in paywall.tsx.
- Food: barcode overlay hides Close up to 15 s; Unsave may carry previous dish id (saved.tsx:73-74, :109); second long press on meal header can raise two delete alerts.
- Gym: session.tsx '?' (:161) and em dash (:412); volume counts unknown planned as 0; freeze sheet '0-day streak'; new-template.tsx:43 kg with no unit; deleted workout keeps old schedule copy; streak notice 'Loading your streak' vs failed text.
- Summary tab: Macros and gym card spinners keep failed text (copy call for Isa).
- Home: Today's plan '0 kcal' when target missing (index.tsx:288); gym double toast; quick-log double tap toast twice.
- Cleanup: duplicated guard in GlassBackButton, GlassCloseButton, GlassButtons; Manage subscription guard repeated in subscription.tsx and leaving.tsx; history.tsx labelFor and isoDaysAgo repeat localDate.ts; muscleName repeats muscleLabel; Profile label hard-coded English.
- Screens: calories card hides on failed read; spinners lack screen reader label; failed Insights dismiss returns; Settings unknown stat reads dash; official Strava button only dims while busy.
- TodayCard: if the account changes while the logged card is mounted, its 'read landed' flag is not reset (path untested).
- Muscle names English in every language (needs decision).
- Weigh-ins: future date accepted; 661.4 lb accepted.
- Test gaps: useHealthBodyMass has no own test file; goalsWeighInHistory passes without API call.
- Delete-account double tap across two frames can skip 'what gets deleted'.
- Two English Privacy strings carry an em dash. lb range message says 66 lb, which is refused. WHOOP sessions have no source label.
- Conditional-message notices are checked by hydrationErrorScreens.test.ts; any new form needs its own check.
- Spinner screen reader copy is the failed text on Macros, gym card, Today card, muscle chart, patterns card and schedule card (needs en, es, fr copy).

## Not fixed
Carbs floored at 0. Setting change during launch read can lose. Shared useApi: older read can land after newer; a slow first read can still be refreshed over. Training days never reach server. Heavy user on low target: protein and fat exceed calories. Signed-out lume://food still opens. training-days.tsx:40 Continue may double push Cuisine. Seven suites print act() warnings (pass today). Food tab suites print gesture handler worklet warnings. 'HTTP undefined' in three failure messages: probably a mock, not checked. VoiceOver may read streak spinner text twice (device only). Busy states checked in Jest only, not on a device. Round 712 has no soak log line of its own. Other render tests may call act(() => handler()) without braces on promise-returning handlers (grep pending).

## Decisions
Calorie floor 1500 (1200 female). Custom goals per account. Deletion: Clerk first; 404 means deleted. Only src/lib/purchases/revenuecat.ts imports RevenueCat. No health or body values in analytics. Analytics off by default. AI consent per account. Legal links open lume.fit. Manual entries win over Health. Health read off by default. Unknown numbers show a dash, never zero. Body weight band 30 to 300 kg. Live AI only in row 20 and owner checks, 30 a day. Jev advisory only. Double push fix: usePushOnce (src/lib/nav.ts). Back and Close re-arm on next frame. Push guards live in shared components. Ownership guard per account or session (src/lib/ownerGuard.ts); useInsights dismiss uses one guard per id (round 715). Flagged report gets one follow-up; second flag parks the leftover. Prompts use one component or one screen per round, at most 5 numbered steps. Streak spinner reuses dashboard.streakLoading; Try again is hidden, not disabled, while the read runs. First read shows the skeleton; only a retry keeps the notice. No new strings during soak. Checkpoints do not add to the soak counter. 8 Dec reopen header: rows 36, 39, 41, 42 treated as handled by the soak rounds since 677; row 39 is data only and body files stay untouched.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin. TZ Australia/Adelaide. Jest: --selectProjects node render --ci, exact paths, run under bash (zsh does not split variables). Never toEqual on render nodes. Local expo-router mocks must define useFocusEffect if the screen uses usePushOnce. Screens importing @clerk/clerk-expo need the Clerk mock or Jest hangs. Repo folder is LumeAI, not VeltAI. No git for Claude Code; read .git/HEAD. Run the full suite after any shared hook change. Run hydrationErrorScreens.test.ts after any LoadFailedNotice or copy change. The Gym tab renders several notices with the same failed text; scope matchers to one notice. Braced act bodies are needed when the handler returns a promise.

## Soak
Counter 5 after clean round 718. Round 719 pending (adds the gym/history and gym/freeze checks). Earlier clean rounds 697 to 718 are listed in SOAK_READ_phase4.md and do not count toward the current run of 10. Checkpoints do not count.

## Loop log
653 to 691: fixes, clean rounds, checkpoints. 677: row 42 BUILT. 679: row 36 BUILT. 682: row 39 BUILT. 683, 684: row 41 BUILT, owner check pending. 685 to 711: Food tab, Settings, Privacy, Leaving, streak, insights, Energy, Gym tab, Summary tab, Today card, muscle chart and patterns card busy states. 712: checkpoint RED (conditional message pattern). 713: pattern widened, checkpoint GREEN. 714: schedule card busy state, clean. 715: useInsights per-id dismiss guard, clean. 716: AI hub and Food tab render tests, clean. 717: Food tab anomaly close render test, clean. 718: stale header comment fix, clean. 719: running (hydration check for gym history and freeze).