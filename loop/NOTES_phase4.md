# Lume Loop Notes: Phase 4 (round 1217, RUNNING)
Goal: every row BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push, merge, switch or run git. Owner steps: OWNER_CHECKS_phase4.md.
Repo: /Users/mohammedisa/Development/projects-app/LumeAI. Check .git/HEAD before each round.
Rules: English only (es and fr untouched), never action ask, never prettier --write, never jest -u. One follow-up per flagged task, then park. Every prompt ends with DONE, CHECKED, BLOCKED, NEXT. Say built, not verified (Isa verifies). Loop rule: max 5 steps, one screen or component per prompt. Every prompt names branch loop/phase4 and forbids git.

## Checkpoint
1215 green (tsc 0, Jest 533 suites, 4696 tests). Next checkpoint 1225.
Go last run at round 1206 (no Go change since).

## Row 31 exit
Clean rounds since last bug: 0 of 10 (last bug 1209). Gate, pin, render, closing-check, sweep, no-change and checkpoint rounds do not count.

## Status
All rows BUILT, none EXACT (Maestro not installed). Owner checks pending: 20, 23, 26, 27, 32. Row 31 PARTIAL.

## Loop queue
- Now (1217): busy state after post-switch reply on New Recipe only (food/new-recipe.tsx). Prompt rewritten after round 1216 was rejected for missing branch rule.
- Then: Quick add (1218), Label scan (1219), one screen each.
- Then: bug hunt by reading code (food log edit for stale data), property test on one pure logic helper.
- Closed: 403 ai-consent item (1215, not a bug in code). Gym log toast and freeze toast (1211, safe).
- Done: new-template (1197), storeInSession (1205), double tap sweep (1204), feedback double tap (1202), gym/schedule (1210), label-scan stale (1209), quick-add stale (1208), New Recipe stale (1207).
- Skip (Blocked): custom goals save, Food tab gram check, Nutrition day, typed numbers.

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec 2026. Run one live scan, rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro. Set a +clerk_test E2E_EMAIL.
3. Apple, RevenueCat and hosted steps: OWNER_CHECKS_phase4.md.
4. Decide project Prettier config.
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
- Units and format: grams, ParameterForm cardio decimals, macro and fibre maximums, goals kJ range, junk refused with no message.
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
SaveFood saves before server confirms. Scan card cannot explain over-limit. Lint import rules. expo export. Two useApi hooks, four units files. Plan uses UTC when zone unreadable. Half-down rounding (1.15 kg shows 1.1). Unused key settings.accountDetails.savedOffline. Notification tests under src/lib/notifications belong in src/__tests__. Secrets scan flags TOKEN literals. Number bar whole mode turns 12.5 into 125. Percent field caps at 100. Label scan per-serving kcal rounding. SavedMealsList and RecipesList call overEntryLimit on own totals. Custom goals never saved. Quiet hours device only. Many files fail prettier --check. store.ts:207 accepts malformed saved quiet hours.

## Parked
Row 23 simulator runs (Maestro). Stepper-wrap render property test. Nested RN-screens dedupe. Energy card error flag. Scan pipeline hunt. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. Saved food and streak freezes bypass queue. 49 id::text queries. Always-failing edit retries silently. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa). Quiet hours carry-over on account switch. Router.push not cleared in measurements.render.test.tsx. productName.test.ts fails on partial 'lumo' text. Skeleton render tests use a stand-in.

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female). Goals refuses below floor, never raises; above 10,000 refused. Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Grams one decimal, calories whole (pending item 9). Goals and onboarding numbers whole only. Support address in src/lib/config/support.ts. Prettier revert chosen (no config). Refused input saves nothing. A mailto link never reports sent. Help rating sets only the rated feature's 30 day hold. Feedback daily limit applies only to unasked prompts. Goals custom targets start from server recommendation. Quick add never logs 0 kcal (needs Isa). Notification save: only last pending save decides undo. Quiet hours steppers wrap. Double tap guard: ref checked at handler start, set with setSaving, cleared on failed save. Stale data: check queueSession() === session before any toast or navigation after a write (quick-add 1208, new-recipe 1207, label-scan 1209). Busy state is cleared on the same early return (1217, New Recipe first). Gym log toast and freeze toast are synchronous, so safe (1211). 403 ai-consent item closed as not a bug in code (1215). Rounds 1211, 1213 and 1215 changed nothing for the bug count. Round 1212 was rejected by the loop and changed nothing. Round 1216 rejected by the loop (7 steps, 3 screens), then rejected again for missing branch rule; 1217 rewritten. Bugs: 1187, 1189, 1193, 1197, 1207, 1208, 1209.

Gotchas: Node 22 at ~/.nvm/versions/node/v22.23.5/bin. Jest --ci only, inside perl alarm, never -u. Timezone Adelaide. Read the branch from .git/HEAD; never run git. Do not run prettier --write. Prove each fix by restoring old lines from a /tmp copy, then cmp. Same-tap double press: call the handler twice inside one act. Go DB: postgres://localhost:5432/lume_test_local?sslmode=disable.