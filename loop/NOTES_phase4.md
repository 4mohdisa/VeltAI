# Lume Loop Notes: Phase 4 (round 1257, RUNNING)
Goal: every row BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push, merge, switch or run git. Owner steps: OWNER_CHECKS_phase4.md.
Rules: English only (es and fr untouched). Never action ask. Never prettier --write. Never jest -u. One follow-up per flagged task, then park. Prompts: one component or screen per prompt, max 8 numbered steps, up to 3 screens of the same kind. Prompts state the branch rule and end DONE, CHECKED, BLOCKED, NEXT.

## Checkpoint
1254 clean: tsc 0; Jest 536/536 suites, 4,740/4,740 tests, 10 snapshots. Next checkpoint: 1262.

## Row 31 exit
Clean rounds since last bug: 0 of 10. Last bug 1248. Clean: 1234, 1238, 1240. Bugs: 1235, 1236, 1237, 1246, 1248. Gate, pin, render, closing-check, sweep, no-change, refactor and checkpoint rounds do not count.

## Status
All rows BUILT, none EXACT (Maestro not installed). Owner checks pending: 20, 23, 26, 27, 32. Row 31 PARTIAL.

## Push guard
usePushOnce in src/lib/nav.ts: pushOnce(href, prepare?) and rearm(). Done: LumeTabBar (1252), food/meals.tsx (1253), (tabs)/gym.tsx (1255), dashboard/plan.tsx (1256).
Queue: (tabs)/food.tsx (1257, this round, merge its local pushOnce, guard /food/calendar). Update source-grep tests after each.

## Closed and fixed
Closed: 1211, 1214, 1215 (not a bug), 1218, 1220, 1226, 1228, 1232, 1234, 1240, 1242, 1243, 1244.
Fixed: 1187 1189 1193 1197 1207 1208 1209 1217 1222 1223 1225 1227 1229 1231 1233 1235 1236 1237 1238 1241 1243 1244 1246 1247 1248.

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec 2026. Run one live scan, rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro. Set a +clerk_test E2E_EMAIL.
3. Apple, RevenueCat, hosted steps: OWNER_CHECKS_phase4.md.
4. Project Prettier config.
5. Product questions: chip vs Help rating; confirm 1135; Reset label vs mode; confirm 1143 to 1197 fixes; grams format; quiet hours null; es and fr for four keys or English only; source of 403 report.

## Blocked on Isa (do not retry)
Product: units, cardio decimals, macro and fibre maximums, goals kJ range, custom targets, goal mode, units persistence, typed 0 macros, pasted -5, energy failed read, kJ custom food kcal, Reset label, 0 kcal Quick add, nutrition day, mutations.ts:567, dish save duplicates, typed numbers, dropped writes after switch (queue.ts), macro split, goals.source.
Shared helpers: wholeNumber, useSendOnce, number parser, date helpers, account switch hook, list hook, relativeTime vs ago, queue keys, screen parsers, export hook, support address, units helper, saveFoodLog return.
Platform: Expo SDK 57, Clerk peers, nested react-native-screens, npm findings, server limits, fibre nullable.
Copy (es and fr off limits): consent, win back, leaving, paywall terms, retention, legal, FAQ, withdrawal, gym duration, signup placeholder, savedMeals.logName.
Feedback 14a: Ask me switch, don't ask again.
Tooling and Apple: Retention access, sandbox, product IDs, push and HealthKit device steps, age rating, demo account, URLs, CI, E2E account, Maestro.
Other: Row 23 flows needing accounts; phase14Regression.test.ts:154; web/lib/site.ts address; project Prettier config; goals custom mode not persisted.
Confirm: scan body 24 MB; light only; Row 28 BUILT vs DIFFERENT; onboarding answers cleared on sign in; pins expo 56.0.24 and expo-router 56.2.22; unsent food names in Keychain; same-day notifications after late permission; sign out with unsaved gym ticks.

## Not fixed (spotted)
SaveFood saves before server confirms. Scan card cannot explain over-limit. Lint import rules. expo export. Two useApi hooks, four units files. Plan uses UTC when zone unreadable. Half-down rounding (1.15 kg shows 1.1). Unused key settings.accountDetails.savedOffline. Notification tests under src/lib/notifications belong in src/__tests__. Secrets scan flags TOKEN literals. Number bar whole mode turns 12.5 into 125. Percent field caps at 100. Label scan kcal rounding. SavedMealsList and RecipesList overEntryLimit on own totals. Quiet hours device only. applyQuietHours: start equal to end. recipeCreate.render worklet console.error. Many files fail prettier --check. One-tap add shows Added before server confirms. Closing scanner during barcode lookup can open detail sheet. Saved food and streak freezes bypass queue. Stale comment in gymStreakStripFootnote.render.test.tsx. Food tab detail sheet and custom food pushes unguarded. Push guard finish migration (food.tsx in progress).

## Parked
Row 23 simulator runs (Maestro). Stepper-wrap render property test. Nested RN-screens dedupe. Energy card error flag. Scan pipeline hunt. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. 49 id::text queries. Always-failing edit retries silently. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa). Quiet hours carry-over on account switch. Router.push not cleared in measurements.render.test.tsx. productName.test.ts fails on partial 'lumo' text. Skeleton render tests use a stand-in. After sign out, read hooks send one request with no token (401, harmless).

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female). Goals refuses below floor, never raises; above 10,000 refused. Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Grams one decimal, calories whole (pending item 5). Support address in src/lib/config/support.ts. Prettier revert chosen (no config). Refused input saves nothing. A mailto link never reports sent. Help rating sets only the rated feature's 30 day hold. Feedback daily limit applies only to unasked prompts. Goals custom targets start from server recommendation. Quick add never logs 0 kcal (needs Isa). Quiet hours steppers wrap. Saved quiet hours not a whole window of minutes 0 to 1439, or start equal to end, read as 22:00 to 07:00; saved null stays off. Saved notification switches kept only when boolean. Saved promotional opt-in: only a saved true opts in. Photo retake uses first angle not yet taken. Barcode late answer after account change: clear overlay only. Logged-days hook keyed to queueSession(). Calendar shows shared SkeletonList while logged-days read is in flight. Stale data: check queueSession() === session before any toast or navigation after a write. Double tap guard: ref checked at handler start, set when action starts, cleared on failed save. Pushes: shared usePushOnce in src/lib/nav.ts. Loop limit: one component per prompt.

Gotchas: Node 22 at ~/.nvm/versions/node/v22.23.5/bin. Jest --ci only, inside perl alarm, never -u. Timezone Adelaide. Read branch from .git/HEAD; never run git. Do not run prettier --write. Go DB: postgres://localhost:5432/lume_test_local?sslmode=disable. Pass changed test files to Jest as separate paths. Check real file names first. Source-grep tests (oneTapGymLog) break on refactors. Do not run pgrep -fl on node wrappers.

## Loop queue
1257 (tabs)/food.tsx push guard (this round). 1262 checkpoint (tsc and full Jest). Then rows 31 soak continues until exit rule met.

LATEST CLAUDE CODE REPORT: see round 1256 (plan.tsx moved to usePushOnce, tsc 0, plan.render.test.tsx 3 of 3 pass).