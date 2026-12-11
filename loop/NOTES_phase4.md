# Lume Loop Notes: Phase 4 (round 723 rewritten and prompted)

NOT FINISHED until every row is BUILT or EXACT and 10 clean soak rounds run in a row. Branch loop/phase4 only. No git by Claude Code. English only. Never touch src/components/body, BODY3D_PLAN.md or body3d. Never choose stop while any row is DIFFERENT or PARTIAL.

## Status
- Rows 36, 39, 41, 42 BUILT (41 owner check pending). No row DIFFERENT or PARTIAL.
- Checkpoint 713 GREEN: 777 suites, 6,328 tests, tsc 0 errors.
- Rounds 721 and 722 clean. Soak counter 9.
- Round 723 was rejected before it ran (prompt lacked the loop/phase4 branch rule). Rewritten and prompted: MyScheduleCard busy state.

## Next
1. If 723 is clean, counter becomes 10 and the soak run is complete. Check SOAK_READ_phase4.md has lines for 721, 722 and 723. Then stop.
2. Red because of real copy or behaviour: do not fix in soak. Record it, reset the counter to 0, decide the fix in a separate round.
3. Candidates after soak: gesture handler worklet warnings (test only); calories card goals loading and error (product call, needs en, es, fr copy).
4. A fix round never counts as clean. A red checkpoint resets the counter to 0.

## Owner checks
See OWNER_CHECKS_phase4.md. Main: device checks rows 36, 39, 41, 42 (kg and lb); TRIAL_DAYS 7 against App Store; native review of es and fr customFood.calorieError and dashboard.energyLoading; live Gemini photo scan; rotate Gemini test key; Maestro install; E2E account; hosted migrations; Strava and WHOOP terms and logo; Apple Artwork Licence and Apple Health icon; reminders on by default; CLAUDE.md Phase 4 line; em dash copy call; streak spinner VoiceOver double read (device only).

## Blocked on Isa (do not retry)
Apple Health read scope; scan calibration; Idempotency-Key; hosted unit migrations; log bounds; non-ASCII digits; minus sign; unknown units; Clerk; SDK 57; npm audit; nested screens; streak for imports; Ask Lume wording; label scan router.back; app-wide double back; kJ preference; kcal per 100 g when kJ chosen; 0 eaten for unlogged days (history.tsx:79); kJ on kcal-only screens (history.tsx:167, :183); WHOOP terms and Apple artwork licence; Keep my plan and Not now double back; _raw deletion; search result plus logs twice on double tap.

## Parked (post launch)
- Signup and onboarding: placeholders untranslated; es and fr missing keys.
- Navigation and paywall: trial line says 7 days from code; same-frame double tap in paywall.tsx.
- Food: barcode overlay hides Close up to 15 s; Unsave may carry previous dish id (saved.tsx:73-74, :109); second long press can raise two delete alerts. CaloriesCard ignores goals read loading and error.
- Gym: session.tsx '?' (:161) and em dash (:412); volume counts unknown planned as 0; freeze sheet '0-day streak'; new-template.tsx:43 kg with no unit; deleted workout keeps old schedule copy.
- Summary and Home: Macros and gym card spinners keep failed text; Today's plan '0 kcal' when target missing (index.tsx:288); gym double toast; quick-log double tap toast twice.
- Cleanup: duplicated guards in GlassBackButton, GlassCloseButton, GlassButtons; Manage subscription guard repeated; history.tsx labelFor and isoDaysAgo repeat localDate.ts; muscleName repeats muscleLabel; Profile label hard-coded English.
- Screens: calories card hides on failed read; spinners lack screen reader label; failed Insights dismiss returns; Settings unknown stat reads dash; official Strava button dims only while busy.
- TodayCard 'read landed' flag not reset when account changes.
- Muscle names English in every language (needs decision).
- Weigh-ins: future date accepted; 661.4 lb accepted.
- Test gaps: useHealthBodyMass has no own test file; goalsWeighInHistory passes without API call.
- Delete-account double tap across two frames can skip 'what gets deleted'.
- Two English Privacy strings carry an em dash. lb range message says 66 lb, refused. WHOOP sessions have no source label.
- Any new conditional-message notice needs its own check in hydrationErrorScreens.test.ts.
- Spinner screen reader copy is the failed text on Macros, gym card, Today card, muscle chart, patterns card, schedule card (needs en, es, fr copy).

## Not fixed
Carbs floored at 0. Setting change during launch read can lose. Shared useApi: older read can land after newer; slow first read can be refreshed over. Training days never reach server. Heavy user on low target: protein and fat exceed calories. Signed-out lume://food still opens. training-days.tsx:40 Continue may double push Cuisine. Food tab suites print gesture handler worklet warnings. 'HTTP undefined' in three failure messages: probably a mock. VoiceOver may read streak spinner twice (device only). Busy states checked in Jest only. Round 712 has no soak line. useInsights dismiss sends twice if called twice for one id. React warns act only once per file.

## Decisions
Calorie floor 1500 (1200 female). Custom goals per account. Deletion: Clerk first; 404 means deleted. Only src/lib/purchases/revenuecat.ts imports RevenueCat. No health or body values in analytics. Analytics off by default. AI consent per account. Legal links open lume.fit. Manual entries win over Health. Health read off by default. Unknown numbers show a dash, never zero. Body weight band 30 to 300 kg. Live AI only in row 20 and owner checks, 30 a day. Jev advisory only. Double push fix: usePushOnce (src/lib/nav.ts). Back and Close re-arm on next frame. Push guards live in shared components. Ownership guard per account or session (src/lib/ownerGuard.ts). Flagged report gets one follow-up; second flag parks the leftover. Prompts: at most 5 numbered steps, one component or screen per round, and every prompt names the loop/phase4 branch rule. Streak spinner reuses dashboard.streakLoading; Try again hidden, not disabled, while the read runs. First read shows the skeleton; only a retry keeps the notice. Spinner text only where the read is streak or gym. No new strings during soak. Checkpoints do not add to the soak counter.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin. TZ Australia/Adelaide. Jest: --selectProjects node render --ci, exact paths, under bash. Never toEqual on render nodes. Local expo-router mocks must define useFocusEffect if the screen uses usePushOnce. Screens importing @clerk/clerk-expo need the Clerk mock or Jest hangs. Repo folder is LumeAI, not VeltAI. No git for Claude Code; read .git/HEAD. Run the full suite after any shared hook change. Run hydrationErrorScreens.test.ts after any LoadFailedNotice or copy change. Scope matchers to one notice on the Gym tab. Braced act bodies are needed when the handler returns a promise.

## Soak
Counter 9 after clean round 722. Round 723 prompted (rewritten after rejection): MyScheduleCard busy state. One more clean round gives 10. Earlier clean rounds 697 to 720 are in SOAK_READ_phase4.md and do not count toward this run. Checkpoints do not count.

## Loop log
653 to 691: fixes, clean rounds, checkpoints. 677: row 42 BUILT. 679: row 36 BUILT. 682: row 39 BUILT. 683, 684: row 41 BUILT, owner check pending. 685 to 711: busy states across Food, Settings, Privacy, Leaving, streak, insights, Energy, Gym, Summary, Today card, muscle chart, patterns card. 712: checkpoint RED (conditional message pattern). 713: pattern widened, checkpoint GREEN. 714 to 720: clean. 721: CaloriesCard act cleanup (test only). 722: verified clean, counter 9. 723: first prompt rejected for missing branch rule; rewritten and prompted (MyScheduleCard busy state).