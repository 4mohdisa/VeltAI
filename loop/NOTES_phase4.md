# Lume Loop Notes: Phase 4 (round 1149, RUNNING)
Goal: every row BUILT or EXACT and soak exit met. Branch loop/phase4 only. Never push, merge, switch or run git. Owner steps: OWNER_CHECKS_phase4.md.
Limits: prompts up to 8 numbered steps, up to 3 screens of one kind. One follow-up per flagged task. No ask. English only: es and fr untouched.

## Checkpoint
Round 1142 full gate green: tsc 0 errors, Jest 514 suites and 4618 tests, Go -race 49 packages ok, TestPG 101 run, 0 skipped.
Round 1149 is a full checkpoint (loop script). Result pending.

## Row 31 exit count
Clean rounds since last bug: 0 of 10.
Bug rounds: 1126, 1130, 1132, 1135, 1139, 1140, 1141, 1143, 1144, 1145, 1146, 1147, 1148.
No-bug rounds: 1124, 1125, 1127, 1131, 1134, 1136. Render-only rounds (1113, 1116, 1128) and gate-only checkpoints do not count. 1137, 1138 rejected. Neither counts.

## Status
All rows BUILT. None EXACT (Maestro not installed). Owner check pending: 20, 23, 26, 27, 32. Row 31 PARTIAL.

## Loop queue
- 1150: ScanReviewCard.tsx gram formatting (weight slider ${v} g, top and side view figures, typical hint).
- Then: NotificationSettingsList read, then add.tsx slot encoding.
- Nutrition day is Blocked, skip it.
- Maestro runs when available.

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec 2026. Run one live scan and rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro. Set a +clerk_test E2E_EMAIL.
3. Apple, RevenueCat and hosted steps: OWNER_CHECKS_phase4.md.
4. Decide the project Prettier config.
5. Confirm the loop targets VeltAI, not the LumeAI working copy.
6. Decide: should a chip shown today block a Help rating of another feature until tomorrow?
7. Confirm 1135: custom targets replaced if you go back to AI and then custom.
8. Decide: 'Reset to AI recommendation' keeps mode on Set my own. Should it switch to AI mode?
9. Confirm 1143, 1144, 1145, 1146, 1147, 1148: + Add size limit; Quick add refuses 0 kcal; scan card, label scan kcal and macro totals use formatNumber and formatDecimal.

## Closed (recent)
1148 label-scan servings (formatDecimal) and macro totals (formatNumber). 1147 label-scan total kcal formatNumber. 1146 label-scan total kcal chosen. 1145 scan card live kcal formatNumber. 1144 My dishes + Add checks size limit. 1143 Quick add refuses 0 kcal. 1141 oversized check on saved dish secondary buttons. 1140, 1139 saved dish opens for chosen meal. 1135 Goals custom targets start from server recommendation. 1134 checkpoint green. 1132 refused notification writes undo. 1130 Help rating holds only its own feature.

## Blocked on Isa (do not retry)
- Label scan English copy: 'labelScan.totalMacros' has no space before g ('1,250g protein'). Fr is correct. Needs copy OK.
- Whole-number cardio fields in ParameterForm.tsx accept decimals. Macro grams and fibre have no maximum.
- Goals: kJ range says kcal (needs en string). Refuses junk with no message.
- Shared helpers need OK: wholeNumber, useSendOnce, number parser, date helpers, account switch hook, list hook, relativeTime vs ago, queue keys, screen parsers, export hook, support address, units helper.
- Nutrition day, mutations.ts:567 edit errors, dish save duplicates per tap.
- Typed numbers: reject, clamp or placeholder. Comma parsing. Dropped writes after direct switch (queue.ts). Macro split (deriveTargets.ts, derive.go). goals.source.
- Expo SDK 57; Clerk peers; nested react-native-screens; npm findings. Server limits (recipe log, saved foods, saved meals). Fibre nullable.
- Product: custom targets, goal mode, units persistence, typed 0 macros, pasted -5, energy failed read, kJ custom food kcal, chip vs Help rating, Reset label vs mode, 0 kcal Quick add.
- Copy (es and fr off limits): consent, win back, leaving, paywall terms, retention, legal, FAQ, withdrawal notice, gym duration, signup placeholder.
- Feedback 14a: 'Ask me for feedback' switch and 'don't ask again'; es and fr for 29 feedback strings and gymSession.durationRequired.
- Tooling and Apple: Retention access, sandbox, product IDs, push and HealthKit device steps, age rating, demo account, URLs, CI, E2E account, Maestro.
- Row 23 flows needing accounts; phase14Regression.test.ts:154 deletion; web/lib/site.ts support address; project Prettier config.
- savedMeals.logName es and fr (English fallback until approved).
- Goals custom mode and targets not persisted (Phase 1 row 13).
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT; onboarding answers cleared on sign in; pins expo 56.0.24 and expo-router 56.2.22; unsent food names in Keychain after sign out; same-day notifications after late permission; sign out with unsaved gym ticks.

## Spotted, not fixed
SaveFood saves before server confirms. Scan card cannot explain over-limit. 403 on covered ai-consent shows Allow. Lint import rules. expo export. Duplicates: two useApi hooks, four units files. Recipe kcal Math.round, no separator over 999 (RecipesList.tsx line 160). Plan uses UTC when zone unreadable. Half-down rounding (1.15 kg shows 1.1). Unused key settings.accountDetails.savedOffline. Notification tests under src/lib/notifications belong in src/__tests__. Secrets scan flags TOKEN literals. Number bar whole mode turns 12.5 into 125. Percent field caps at 100. Quiet hours steppers do not wrap past midnight. Two refused notification saves show two toasts. add.tsx slot not URL-encoded (harmless). My dishes grams and protein not formatted (partly fixed 1148 label scan only). + Add no double tap guard. ScanReviewCard: weight slider raw grams, top and side view figures, typical hint unformatted. 1/2x, 1x, 2x buttons can set weight outside slider range under 20 g. Label scan per-serving kcal box uses raw String(Math.round()) (may be intentional, editable field).

## Parked
Row 23 simulator runs (Maestro). Nested RN-screens dedupe. Energy card error flag. Scan pipeline hunt. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. Saved food and streak freezes bypass queue. 49 id::text queries. Always-failing edit retries silently. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa). Quiet hours carry-over on account switch. Router.push not cleared in measurements.render.test.tsx. productName.test.ts fails on partial 'lumo' text. Skeleton render tests use a stand-in. Custom Goals targets not saved (Phase 1 parked). Label scan English space before g (see Blocked).

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female); Goals refuses below floor, never raises; above 10,000 refused. Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Grams one decimal, calories whole. Goals and onboarding numbers whole only. Support address in src/lib/config/support.ts. Prettier revert chosen (no config). Refused input saves nothing. A mailto link never reports sent, so support feedback is never cleared. Help rating sets only the rated feature's 30 day hold. Feedback daily limit applies only to unasked prompts. Goals custom targets start from server recommendation. Quick add never logs 0 kcal (1143, needs Isa). 1144 My dishes + Add checks entry limit (needs Isa). 1145, 1147, 1148 chose formatting fixes on scan card, label scan kcal and label scan macros. 1148 leftover parked after its one follow-up. 1149 chose the checkpoint over Jev's ScanReviewCard pick: the loop script flags this round as a checkpoint and the last full gate was 1142. Jev cannot see the flag. Jev advisory only; Jev ask not used (Isa: never ask). 1137, 1138 rejected by the loop.

Gotchas: Node 22 at ~/.nvm/versions/node/v22.23.5/bin. jest --ci only, inside perl alarm. Timezone Adelaide. Read the branch from .git/HEAD; never run git. Do not run prettier --write. Go DB: postgres://localhost:5432/lume_test_local?sslmode=disable.