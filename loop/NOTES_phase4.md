# Lume Loop Notes: Phase 4 (round 1169, RUNNING)
Goal: every row BUILT or EXACT and soak exit met. Branch loop/phase4 only. Never push, merge, switch or run git. Owner steps: OWNER_CHECKS_phase4.md.
Limits: prompts up to 8 numbered steps per brief; loop allows 5 (see Blocked item 11). Up to 3 screens per prompt. One follow-up per flagged task. No ask. English only: es and fr untouched.

## Checkpoint
Round 1163 green: tsc 0, Jest 520 suites and 4632 tests, snapshots 10 of 10. Go -race 49 ok, TestPG 101 run, 0 skipped (round 1149).
Since then: 1164 notification fix, 1165 Quick add slot test, 1166 RecipesList kcal format, 1168 targeted check of 23 files (all pass, tsc 0).
Next full checkpoint: round 1177.

## Row 31 exit count
Clean rounds since last bug: 1 of 10 (1168 targeted check, no bug; 1167 read, no bug). Last bug: 1164 (NotificationSettingsList overlapping saves). Gate-only, render-only, closing-check and dedupe rounds do not count.

## Status
All rows BUILT. None EXACT (Maestro not installed). Owner check pending: 20, 23, 26, 27, 32. Row 31 PARTIAL.

## Loop queue
- Now: 1169 read add.tsx ?slot= encoding (bug hunt, read a screen).
- Then: barcode 'Try again' after failed lookup (bug hunt, read a screen).
- Then: full Jest at checkpoint 1177.
- Parked: quiet hours wrap (only if a real bug is shown).
- Skip: Food tab gram check, Nutrition day (both Blocked).

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec 2026. Run one live scan and rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro. Set a +clerk_test E2E_EMAIL.
3. Apple, RevenueCat and hosted steps: OWNER_CHECKS_phase4.md.
4. Decide the project Prettier config.
5. Confirm the loop targets VeltAI, not the LumeAI working copy.
6. Decide: should a chip shown today block a Help rating of another feature until tomorrow?
7. Confirm 1135: custom targets are replaced if you go back to AI and then custom.
8. Decide: 'Reset to AI recommendation' keeps mode on Set my own. Switch to AI mode?
9. Confirm 1143 to 1159 shared helpers, the + Add size limit and the Quick add 0 kcal refusal.
10. Decide: grams one decimal (250.0 g) or whole grams (250 g).
11. Loop rule: brief says 8 steps per prompt, loop allows 5. Confirm which stands.

## Closed (recent)
1168 targeted tsc and Jest for 1164 to 1166: 23 files pass, no change. 1167 followToday read of Quick add, label scan, SavedMealsList, RecipesList: no bug. 1166 RecipesList kcal thousands separator via formatNumber, with render test. 1165 Quick add ?slot= test (test only). 1164 NotificationSettingsList overlapping saves fixed. 1163 checkpoint green. 1162 barcode-scan.tsx read: no bug. 1160 and 1161 Quick add read: no bug. 1159 saved.tsx size check and shared foodItemFromSaved. 1156 saved dish slot list from shared SLOTS. 1153 scan review slider unit from food.gramsUnit. 1139 and 1140 saved dish logs into chosen meal. 1135 custom targets start from recommendation. 1130 Help rating holds only its own feature.

## Blocked on Isa (do not retry)
- Grams: one decimal vs whole grams.
- Label scan English copy: no space before g in 'labelScan.totalMacros' and 'P {{protein}}g'.
- ParameterForm.tsx cardio whole-number fields accept decimals. Macro grams and fibre have no maximum.
- Goals: kJ range message says kcal and needs an en string. Junk refused with no message.
- Shared helpers need OK: wholeNumber, useSendOnce, number parser, date helpers, account switch hook, list hook, relativeTime vs ago, queue keys, screen parsers, export hook, support address, units helper.
- Nutrition day. mutations.ts:567 edit errors. Dish save duplicates per tap.
- Typed numbers: reject, clamp or placeholder. Comma parsing. Dropped writes after direct switch (queue.ts). Macro split (deriveTargets.ts, derive.go). goals.source.
- Expo SDK 57; Clerk peers; nested react-native-screens; npm findings. Server limits (recipe log, saved foods, saved meals). Fibre nullable.
- Product: custom targets, goal mode, units persistence, typed 0 macros, pasted -5, energy failed read, kJ custom food kcal, chip vs Help rating, Reset label vs mode, 0 kcal Quick add.
- Copy (es and fr off limits): consent, win back, leaving, paywall terms, retention, legal, FAQ, withdrawal notice, gym duration, signup placeholder.
- Feedback 14a: 'Ask me for feedback' switch, 'don't ask again', es and fr for feedback strings.
- Tooling and Apple: Retention access, sandbox, product IDs, push and HealthKit device steps, age rating, demo account, URLs, CI, E2E account, Maestro.
- Row 23 flows needing accounts; phase14Regression.test.ts:154 deletion; web/lib/site.ts support address; project Prettier config.
- savedMeals.logName es and fr. Goals custom mode and targets not persisted (Phase 1 row 13).
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT; onboarding answers cleared on sign in; pins expo 56.0.24 and expo-router 56.2.22; unsent food names in Keychain after sign out; same-day notifications after late permission; sign out with unsaved gym ticks.

## Spotted, not fixed
SaveFood saves before server confirms. Scan card cannot explain over-limit. 403 on covered ai-consent shows Allow. Lint import rules. expo export. Duplicates: two useApi hooks, four units files. Plan uses UTC when zone unreadable. Half-down rounding (1.15 kg shows 1.1). Unused key settings.accountDetails.savedOffline. Notification tests under src/lib/notifications belong in src/__tests__. Secrets scan flags TOKEN literals. Number bar whole mode turns 12.5 into 125. Percent field caps at 100. Quiet hours steppers do not wrap past midnight. Quiet hours null cannot be re-enabled. Two refused notification saves show two toasts. Notification error toast reuses food key preferences.food.saveFailed. add.tsx slot not URL-encoded (in progress 1169). + Add no double tap guard. Label scan per-serving kcal uses raw String(Math.round()). SavedMealsList and RecipesList call overEntryLimit on own totals. Cold lume:// link to quick-add or meals without tabs could log to yesterday if left open across midnight (not reachable from inside the app). Barcode 'Try again' after failed lookup only clears the error. Quick add, label scan, SavedMealsList, RecipesList read selectedFoodDate() without followToday(); safe because tabs keep the day current.

## Parked
Row 23 simulator runs (Maestro). Nested RN-screens dedupe. Energy card error flag. Scan pipeline hunt. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. Saved food and streak freezes bypass queue. 49 id::text queries. Always-failing edit retries silently. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa). Quiet hours carry-over on account switch. Router.push not cleared in measurements.render.test.tsx. productName.test.ts fails on partial 'lumo' text. Skeleton render tests use a stand-in. Custom Goals targets not saved.

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female). Goals refuses below floor, never raises; above 10,000 refused. Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Grams one decimal, calories whole (pending item 10). Goals and onboarding numbers whole only. Support address in src/lib/config/support.ts. Prettier revert chosen (no config). Refused input saves nothing. A mailto link never reports sent. Help rating sets only the rated feature's 30 day hold. Feedback daily limit applies only to unasked prompts. Goals custom targets start from server recommendation. Quick add never logs 0 kcal (needs Isa). My dishes + Add checks entry limit (needs Isa). Jev ask signal ignored (brief forbids ask). Notification save: only the last pending save decides undo (1164). Loop rejects prompts over 5 numbered steps; prompts kept at 5. 1165: slot test added, no app change. 1166: kcal uses formatNumber, no behaviour change beyond separator. 1168: targeted check of 23 files, no change. 1169: add.tsx slot encoding chosen as bug hunt; Jev stop and ask signals ignored (brief forbids ask). Full Jest at 1177.

Gotchas: Node 22 at ~/.nvm/versions/node/v22.23.5/bin. Jest --ci only, inside perl alarm, never -u. Timezone Adelaide. Read the branch from .git/HEAD; never run git. Do not run prettier --write. Go DB: postgres://localhost:5432/lume_test_local?sslmode=disable.