# Lume Loop Notes: Phase 4 (round 1240, RUNNING)
Goal: every row BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push, merge, switch or run git. Owner steps: OWNER_CHECKS_phase4.md.
Rules: English only (es and fr untouched). Never action ask. Never prettier --write. Never jest -u. One follow-up per flagged task, then park. Prompts: max 5 numbered steps (the loop enforces 5 even though Isa's 26 Nov line allows 8). Prompts end DONE, CHECKED, BLOCKED, NEXT. Use the word built, never verified. Every prompt includes the loop/phase4 branch rule.

## Checkpoint
Round 1230 green: tsc 0 errors, Jest 535 suites, 4719 tests, 10 snapshots. Next checkpoint 1240 (not run yet: round 1239 prompt was rejected for step count; rerun as the checkpoint once the Gym follow-up is done).

## Row 31 exit
Clean rounds since last bug: 0 of 10 (last bug 1237). Gate, pin, render, closing-check, sweep, no-change and checkpoint rounds do not count. Clean: 1234, 1238 (gym push guard, built, four old render tests not yet run). Bugs: 1235, 1236, 1237.

## Status
All rows BUILT, none EXACT (Maestro not installed). Owner checks pending: 20, 23, 26, 27, 32. Row 31 PARTIAL.

## Loop queue
- 1239 (rejected for 6 steps, re-issued as 1240): run the four Gym tab render tests (gymLogButtonEveryDay, gymMidnight, gymStreakSkeleton, gymStreakStripFootnote) plus gymTab.pushGuard. Follow-up to 1238, once only.
- Next: plan screen /food/add push (one screen).
- Then Food tab, one screen per round: calendar (day label, week strip), Nutrition (calories card), logged row and search result detail sheet, custom food.
- Then consider one shared push guard hook (four copies: LumeTabBar, meals, food, gym).
- Checkpoint after the Gym follow-up.

## Closed and fixed
Closed: gym toasts (1211); quick add busy (1218); label scan busy (1220); promo opt-in (1226); ai-consent 403 (1214, 1215, not a bug); saved.tsx (1228); meals.tsx (1232); energy reads after sign out (1234).
Fixed: 1187, 1189, 1193, 1197, 1207, 1208, 1209, 1217, 1222, 1223, 1225, 1227, 1229, 1231, 1233, 1235, 1236, 1237 (Food tab four /food/add pushes), 1238 (Gym tab six pushes, one open ref).

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec 2026. Run one live scan, rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro. Set a +clerk_test E2E_EMAIL.
3. Apple, RevenueCat and hosted steps: OWNER_CHECKS_phase4.md.
4. Project Prettier config.
5. Product questions: chip vs Help rating; confirm 1135; Reset label vs mode; confirm 1143 to 1197 fixes; grams format; quiet hours null; es and fr for four keys or English only; source of 403 report.

## Blocked on Isa (do not retry)
Units, cardio decimals, macro and fibre maximums, goals kJ range, junk refused with no message. Shared helpers: wholeNumber, useSendOnce, number parser, date helpers, account switch hook, list hook, relativeTime vs ago, queue keys, screen parsers, export hook, support address, units helper, saveFoodLog return on session change. Product: custom targets, goal mode, units persistence, typed 0 macros, pasted -5, energy failed read, kJ custom food kcal, Reset label vs mode, 0 kcal Quick add, nutrition day, mutations.ts:567, dish save duplicates per tap. Typed numbers: reject, clamp or placeholder; comma parsing; dropped writes after direct switch (queue.ts); macro split (deriveTargets.ts, derive.go); goals.source. Platform: Expo SDK 57; Clerk peers; nested react-native-screens; npm findings; server limits; fibre nullable. Copy (es and fr off limits): consent, win back, leaving, paywall terms, retention, legal, FAQ, withdrawal, gym duration, signup placeholder, savedMeals.logName. Feedback 14a: Ask me switch, don't ask again. Tooling and Apple: Retention access, sandbox, product IDs, push and HealthKit device steps, age rating, demo account, URLs, CI, E2E account, Maestro. Row 23 flows needing accounts; phase14Regression.test.ts:154; web/lib/site.ts support address; project Prettier config. Goals custom mode and targets not persisted. Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT; onboarding answers cleared on sign in; pins expo 56.0.24 and expo-router 56.2.22; unsent food names in Keychain after sign out; same-day notifications after late permission; sign out with unsaved gym ticks.

## Not fixed (spotted)
SaveFood saves before server confirms. Scan card cannot explain over-limit. Lint import rules. expo export. Two useApi hooks, four units files. Plan uses UTC when zone unreadable. Half-down rounding (1.15 kg shows 1.1). Unused key settings.accountDetails.savedOffline. Notification tests under src/lib/notifications belong in src/__tests__. Secrets scan flags TOKEN literals. Number bar whole mode turns 12.5 into 125. Percent field caps at 100. Label scan per-serving kcal rounding. SavedMealsList and RecipesList call overEntryLimit on own totals. Custom goals never saved. Quiet hours device only. applyQuietHours (schedule.ts): start equal to end. recipeCreate.render worklet console.error. Many files fail prettier --check. One-tap add shows Added before server confirms (Isa to decide). Closing the scanner during a barcode lookup can open the detail sheet. Saved food and streak freezes bypass queue. Hooks send one token-less read after sign out (harmless). Push guard now in four files (LumeTabBar, meals, food, gym).

## Parked
Row 23 simulator runs (Maestro). Stepper-wrap render property test. Nested RN-screens dedupe. Energy card error flag. Scan pipeline hunt. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. 49 id::text queries. Always-failing edit retries silently. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa). Quiet hours carry-over on account switch. Router.push not cleared in measurements.render.test.tsx. productName.test.ts fails on partial 'lumo' text. Skeleton render tests use a stand-in. Photo shots in the order taken (harmless).

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female). Goals refuses below floor, never raises; above 10,000 refused. Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Grams one decimal, calories whole (pending item 5). Support address in src/lib/config/support.ts. Prettier revert chosen (no config). Refused input saves nothing. A mailto link never reports sent. Help rating sets only the rated feature's 30 day hold. Feedback daily limit applies only to unasked prompts. Goals custom targets start from server recommendation. Quick add never logs 0 kcal (needs Isa). Quiet hours steppers wrap. Saved quiet hours not a whole window of minutes 0 to 1439, or start equal to end, read as 22:00 to 07:00 (1222, 1225); saved null stays off. Saved notification switches kept only when boolean, else default; unknown keys dropped (1223). Saved promotional opt-in: only a saved true opts in (1226). Photo retake uses the first angle not yet taken (1227). Barcode late answer after account change: clear overlay only (1229). Logged-days hook keyed to queueSession() (1231). Calendar shows shared SkeletonList while logged-days read is in flight (1233).
Stale data and busy state: check queueSession() === session before any toast or navigation after a write. Release busy state and double tap ref on the same early return. Double tap guard: ref checked at handler start, set when the action starts, cleared on failed save. Menu rows (1235): ref reset by the next plus press. Recipe, screen, tab and gym pushes (1236, 1237, 1238): ref reset on return (useFocusEffect). Same-tap double press test: call the handler twice inside one act.
Rounds 1211, 1213, 1215, 1234 changed nothing for the bug count. Round 1212 rejected by the loop. Round 1216 rejected twice; 1217 rewritten. Round 1229 and 1235 prompts rejected (branch rule missing; 8 steps); rewritten. Round 1238 prompt rejected for covering more than one screen; split into one screen per round. Round 1238 report flagged by the automatic check (four existing tests not run): follow-up once. Round 1239 prompt rejected for 6 numbered steps; re-issued in 1240 with 5.

Gotchas: Node 22 at ~/.nvm/versions/node/v22.23.5/bin. Jest --ci only, inside perl alarm, never -u. Timezone Adelaide. Read the branch from .git/HEAD; never run git. Do not run prettier --write. Prove each fix by restoring old lines from a /tmp copy, then cmp. Go DB: postgres://localhost:5432/lume_test_local?sslmode=disable. Prompts can misname things: check the real file first (withQuietHours is the store merge; applyQuietHours in schedule.ts is the scheduler check). Pass changed test files to Jest as separate paths.