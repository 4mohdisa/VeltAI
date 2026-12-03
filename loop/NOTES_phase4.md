# Lume Loop Notes: Phase 4 (round 1230, RUNNING)
Goal: every row BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push, merge, switch or run git. Owner steps: OWNER_CHECKS_phase4.md.
Rules: English only (es and fr untouched), never action ask, never prettier --write, never jest -u. One follow-up per flagged task, then park. Prompts end with DONE, CHECKED, BLOCKED, NEXT. Every prompt names loop/phase4 and the .git/HEAD check.

## Checkpoint
1230 running: tsc and full app Jest, no file changes. Last green: 1224 (tsc 0 errors, Jest 534/534 suites, 4705 tests, 10 snapshots). Next checkpoint 1240.

## Row 31 exit
Clean rounds since last bug: 0 of 10 (last bug 1229, the barcode lookup). Gate, pin, render, closing-check, sweep, no-change and checkpoint rounds do not count.

## Status
All rows BUILT, none EXACT (Maestro not installed). Owner checks pending: 20, 23, 26, 27, 32. Row 31 PARTIAL.

## Loop queue
- Now (1230): checkpoint, full tsc and Jest, no edits.
- Then (1231): read src/app/food/calendar.tsx.
- Then: meal screens.
- Checkpoint 1240.

## Closed and fixed
Closed: gym log and freeze toasts (1211); quick add busy (1218); label scan busy (1220); promotional opt-in (1226); ai-consent 403 report (1214, 1215, not a bug); saved.tsx (1228, clean).
Bugs fixed: 1187, 1189, 1193, 1197, 1207, 1208, 1209, 1217, 1222, 1223, 1225, 1227, 1229 (barcode-scan.tsx: a late lookup after sign out or switch now only clears the overlay).

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec 2026. Run one live scan, rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro. Set a +clerk_test E2E_EMAIL.
3. Apple, RevenueCat and hosted steps: OWNER_CHECKS_phase4.md.
4. Project Prettier config.
5. Chip shown today blocks a Help rating of another feature until tomorrow?
6. Confirm 1135: custom targets replaced if you go back to AI then custom.
7. Reset to AI recommendation keeps mode on Set my own. Switch to AI mode?
8. Confirm 1143 to 1197 fixes and guards.
9. Grams: one decimal (250.0 g) or whole (250 g)? Space before g?
10. Confirm 5 steps per prompt (loop) or 8 (brief).
11. Quiet hours null: off, or editable from default?
12. es and fr text for notifications.saveFailed, settings.accountDetails.nameNotSaved, settings.privacyDetails.aiTurnOffNotSaved, or confirm English only.
13. Source of the '403 on covered ai-consent request shows Allow' report: device or test?

## Blocked on Isa (do not retry)
- Units: grams, cardio decimals, macro and fibre maximums, goals kJ range, junk refused with no message.
- Shared helpers needing OK: wholeNumber, useSendOnce, number parser, date helpers, account switch hook, list hook, relativeTime vs ago, queue keys, screen parsers, export hook, support address, units helper, saveFoodLog return on session change.
- Product: custom targets, goal mode, units persistence, typed 0 macros, pasted -5, energy failed read, kJ custom food kcal, chip vs Help rating, Reset label vs mode, 0 kcal Quick add, nutrition day, mutations.ts:567, dish save duplicates per tap.
- Typed numbers: reject, clamp or placeholder; comma parsing; dropped writes after direct switch (queue.ts); macro split (deriveTargets.ts, derive.go); goals.source.
- Platform: Expo SDK 57; Clerk peers; nested react-native-screens; npm findings; server limits (recipe log, saved foods, saved meals); fibre nullable.
- Copy (es and fr off limits): consent, win back, leaving, paywall terms, retention, legal, FAQ, withdrawal, gym duration, signup placeholder, savedMeals.logName.
- Feedback 14a: Ask me switch, don't ask again, feedback es and fr.
- Tooling and Apple: Retention access, sandbox, product IDs, push and HealthKit device steps, age rating, demo account, URLs, CI, E2E account, Maestro.
- Row 23 flows needing accounts; phase14Regression.test.ts:154 deletion; web/lib/site.ts support address; project Prettier config.
- Goals custom mode and targets not persisted.
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT; onboarding answers cleared on sign in; pins expo 56.0.24 and expo-router 56.2.22; unsent food names in Keychain after sign out; same-day notifications after late permission; sign out with unsaved gym ticks.

## Not fixed (spotted)
SaveFood saves before server confirms. Scan card cannot explain over-limit. Lint import rules. expo export. Two useApi hooks, four units files. Plan uses UTC when zone unreadable. Half-down rounding (1.15 kg shows 1.1). Unused key settings.accountDetails.savedOffline. Notification tests under src/lib/notifications belong in src/__tests__. Secrets scan flags TOKEN literals. Number bar whole mode turns 12.5 into 125. Percent field caps at 100. Label scan per-serving kcal rounding. SavedMealsList and RecipesList call overEntryLimit on own totals. Custom goals never saved. Quiet hours device only. applyQuietHours in schedule.ts: check start equal to end. recipeCreate.render worklet console.error (test noise). Many files fail prettier --check. Photo shots go in the order taken (harmless). One-tap add shows Added before server confirms (offline queue design, Isa to decide). Closing the scanner during a barcode lookup can still open the detail sheet (separate from the account switch case, needs its own round). barcode-scan.tsx and calendar.tsx were both checked for this.

## Parked
Row 23 simulator runs (Maestro). Stepper-wrap render property test. Nested RN-screens dedupe. Energy card error flag. Scan pipeline hunt. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. Saved food and streak freezes bypass queue. 49 id::text queries. Always-failing edit retries silently. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa). Quiet hours carry-over on account switch. Router.push not cleared in measurements.render.test.tsx. productName.test.ts fails on partial 'lumo' text. Skeleton render tests use a stand-in.

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female). Goals refuses below floor, never raises; above 10,000 refused. Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Grams one decimal, calories whole (pending item 9). Goals and onboarding numbers whole only. Support address in src/lib/config/support.ts. Prettier revert chosen (no config). Refused input saves nothing. A mailto link never reports sent. Help rating sets only the rated feature's 30 day hold. Feedback daily limit applies only to unasked prompts. Goals custom targets start from server recommendation. Quick add never logs 0 kcal (needs Isa). Notification save: only last pending save decides undo. Quiet hours steppers wrap. Saved quiet hours not a whole window of minutes 0 to 1439, or start equal to end, read as default 22:00 to 07:00 (1222, 1225); saved null stays off. Saved notification switches: kept only when boolean, otherwise default; unknown keys dropped (1223). Saved promotional opt-in: only a saved true opts in (1226). Photo retake uses the first angle not yet taken (1227). Barcode late answer after account change: clear overlay only (1229).
Stale data and busy state: check queueSession() === session before any toast or navigation after a write (1207, 1208, 1209, 1229). Release busy state and double tap ref on the same early return (1217, 1218, 1220). Double tap guard: ref checked at handler start, set with setSaving, cleared on failed save. Same-tap double press test: call the handler twice inside one act.
Rounds 1211, 1213, 1215 changed nothing for the bug count. Round 1212 rejected by the loop. Round 1216 rejected twice; 1217 rewritten. Round 1229 rewrote a prompt rejected for missing the loop/phase4 branch rule. Rounds 1219, 1221, 1224, 1230: checkpoints or Jev picks. Round 1220: label scan. Rounds 1222, 1223: property tests, each found a bug. Round 1225: quiet hours start equal to end. Round 1226: promotional opt-in property test, clean. Round 1227: photo-capture read, found the retake bug. Round 1228: saved.tsx read, clean. Round 1229: barcode-scan read, found the late lookup bug.

Gotchas: Node 22 at ~/.nvm/versions/node/v22.23.5/bin. Jest --ci only, inside perl alarm, never -u. Timezone Adelaide. Read the branch from .git/HEAD; never run git. Do not run prettier --write. Prove each fix by restoring old lines from a /tmp copy, then cmp. Go DB: postgres://localhost:5432/lume_test_local?sslmode=disable.