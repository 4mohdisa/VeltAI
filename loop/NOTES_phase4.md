# Lume Loop Notes: Phase 4 (round 1190, RUNNING)
Goal: every row BUILT or EXACT and soak exit met. Branch loop/phase4 only. Never push, merge, switch or run git. Owner steps: OWNER_CHECKS_phase4.md.
Rules: prompts start with branch check, max 5 numbered steps, one component per prompt. English only: es and fr untouched. Never use action ask.

## Checkpoint
Round 1177 green: tsc 0 errors, Jest 526 suites, 4649 tests, 10 snapshots.
Next full checkpoint: round 1191 (tsc plus whole Jest suite).

## Row 31 exit count
Clean rounds since last bug: 0 of 10 (last bug 1189, label scan double save). Gate, render, closing-check, sweep and dedupe rounds do not count.

## Status
All rows BUILT. None EXACT (Maestro not installed). Owner check pending: 20, 23, 26, 27, 32. Row 31 PARTIAL.

## Loop queue
- Now: custom food save double tap check (1190).
- Then: quick add slotFromLink render test in the 1191 checkpoint.
- Then: 1191 full checkpoint.
- Then: label scan line 167 followToday check.
- Skip (Blocked): custom goals save, Food tab gram check, Nutrition day, typed numbers.

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec 2026. Run one live scan and rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro. Set a +clerk_test E2E_EMAIL.
3. Apple, RevenueCat and hosted steps: OWNER_CHECKS_phase4.md.
4. Decide the project Prettier config.
5. Confirm the loop targets VeltAI, not the LumeAI working copy.
6. Decide: should a chip shown today block a Help rating of another feature until tomorrow?
7. Confirm 1135: custom targets are replaced if you go back to AI and then custom.
8. Decide: Reset to AI recommendation keeps mode on Set my own. Switch to AI mode?
9. Confirm 1143 to 1189 fixes, the + Add size limit, the Quick add 0 kcal refusal, the quiet hours wrap, the cold anchor fixes, the quick add double tap guard and the label scan double tap guard.
10. Decide: grams one decimal (250.0 g) or whole grams (250 g).
11. Loop rule: brief says 8 steps per prompt, loop allows 5. Confirm which stands.
12. Decide: quiet hours null means off or editable from default?
13. Give es and fr text for notifications.saveFailed, settings.accountDetails.nameNotSaved, settings.privacyDetails.aiTurnOffNotSaved and the other English-only keys (or confirm English only).

## Closed (recent)
1189 label scan save double tap guard (sending ref, test labelScan.doublePress.render). Flagged twice by the automatic check; leftover parked. 1188 quick add test follow-up: no code change. 1187 + Add double tap guard in quick add. 1186 cold anchor sweep: no gap. 1185 account display name uses settings.accountDetails.nameNotSaved (en only). 1184 privacy not-saved message has its own key. 1183 notification error toast uses notifications.saveFailed. 1181 label-scan cold anchor. 1180 RecipesList cold anchor. 1179 SavedMealsList cold anchor. 1175 Quick add anchors to today. 1173 quiet hours null row fixed. 1171 quiet hours wrap. 1170 barcode Try again re-arms scanner. 1164 notification saves overlap fixed. 1130 Help rating holds only its own feature.

## Blocked on Isa (do not retry)
- Grams: one decimal vs whole grams. Label scan English spacing before g.
- ParameterForm cardio whole-number fields accept decimals. Macro grams and fibre have no maximum.
- Goals: kJ range message says kcal and needs en string. Junk refused with no message.
- Shared helpers need OK: wholeNumber, useSendOnce, number parser, date helpers, account switch hook, list hook, relativeTime vs ago, queue keys, screen parsers, export hook, support address, units helper.
- Nutrition day. mutations.ts:567 edit errors. Dish save duplicates per tap.
- Typed numbers: reject, clamp or placeholder. Comma parsing. Dropped writes after direct switch (queue.ts). Macro split (deriveTargets.ts, derive.go). goals.source.
- Expo SDK 57; Clerk peers; nested react-native-screens; npm findings. Server limits (recipe log, saved foods, saved meals). Fibre nullable.
- Product: custom targets, goal mode, units persistence, typed 0 macros, pasted -5, energy failed read, kJ custom food kcal, chip vs Help rating, Reset label vs mode, 0 kcal Quick add, quiet hours null meaning.
- Copy (es and fr off limits): consent, win back, leaving, paywall terms, retention, legal, FAQ, withdrawal, gym duration, signup placeholder.
- Feedback 14a: Ask me for feedback switch, don't ask again, feedback es and fr.
- Tooling and Apple: Retention access, sandbox, product IDs, push and HealthKit device steps, age rating, demo account, URLs, CI, E2E account, Maestro.
- Row 23 flows needing accounts; phase14Regression.test.ts:154 deletion; web/lib/site.ts support address; project Prettier config.
- savedMeals.logName es and fr. Goals custom mode and targets not persisted (Phase 1 row 13).
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT; onboarding answers cleared on sign in; pins expo 56.0.24 and expo-router 56.2.22; unsent food names in Keychain after sign out; same-day notifications after late permission; sign out with unsaved gym ticks.

## Spotted, not fixed
- label-scan.tsx line 167 reads selectedFoodDate() without followToday().
- SaveFood saves before server confirms. Scan card cannot explain over-limit. 403 on covered ai-consent shows Allow. Lint import rules. expo export.
- Duplicates: two useApi hooks, four units files. Plan uses UTC when zone unreadable. Half-down rounding (1.15 kg shows 1.1).
- Unused key settings.accountDetails.savedOffline. Notification tests under src/lib/notifications belong in src/__tests__.
- Secrets scan flags TOKEN literals. Number bar whole mode turns 12.5 into 125. Percent field caps at 100.
- Label scan per-serving kcal raw rounding. SavedMealsList and RecipesList call overEntryLimit on own totals.
- Custom goals are never saved. Quiet hours are device only (no backend). Many files fail prettier --check (already before 1184).

## Parked
Leftover of 1189 (flagged twice, rule 6): re-run label scan tests labelScan.render, labelScan.numbers, labelScanRetry, labelScanSlot, labelScanMacroFormat, labelScanTotalKcalFormat, labelScan.coldAnchor against the save guard. Row 23 simulator runs (Maestro). Nested RN-screens dedupe. Energy card error flag. Scan pipeline hunt. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. Saved food and streak freezes bypass queue. 49 id::text queries. Always-failing edit retries silently. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa). Quiet hours carry-over on account switch. Router.push not cleared in measurements.render.test.tsx. productName.test.ts fails on partial 'lumo' text. Skeleton render tests use a stand-in. Custom Goals targets not saved. Quiet hours shape checks (store.ts 207). 1188 flag leftover (second flag on 1187 task, rule 6).

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female). Goals refuses below floor, never raises; above 10,000 refused. Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Grams one decimal, calories whole (pending item 10). Goals and onboarding numbers whole only. Support address in src/lib/config/support.ts. Prettier revert chosen (no config). Refused input saves nothing. A mailto link never reports sent. Help rating sets only the rated feature's 30 day hold. Feedback daily limit applies only to unasked prompts. Goals custom targets start from server recommendation. Quick add never logs 0 kcal (needs Isa). My dishes + Add checks entry limit (needs Isa). Jev ask signal ignored (brief forbids ask). Notification save: only last pending save decides undo (1164). Prompts: 5 numbered steps max, one component, branch check first (1175). Quiet hours steppers wrap (1171). 1181: label-scan cold anchor fixed. 1182: double toast not reproduced. 1183: toast key notifications.saveFailed accepted. 1184: privacy not-saved message gets its own en key. 1185: account display name gets its own en key (nameNotSaved). 1186: sweep found no cold anchor gap. 1187: + Add double tap guard in quick add. 1188: follow-up on flagged 1187 round, no code change; leftover parked. 1189: label scan save guard added (sending ref, same as quick add). 1187 and 1189 count as bugs.

Gotchas: Node 22 at ~/.nvm/versions/node/v22.23.5/bin. Jest --ci only, inside perl alarm, never -u. Timezone Adelaide. Read the branch from .git/HEAD; never run git. Do not run prettier --write. Go DB: postgres://localhost:5432/lume_test_local?sslmode=disable.