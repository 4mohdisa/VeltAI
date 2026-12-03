# Lume Loop Notes: Phase 4 (round 1153, RUNNING)
Goal: every row BUILT or EXACT and soak exit met. Branch loop/phase4 only. Never push, merge, switch or run git. Owner steps: OWNER_CHECKS_phase4.md.
Limits: prompts up to 8 numbered steps, up to 3 screens of one kind. One follow-up per flagged task. No ask. English only: es and fr untouched.

## Checkpoint
Round 1149 green: tsc 0, Jest 518 suites and 4625 tests, Go -race 49 ok, TestPG 101 run, 0 skipped.
Next full checkpoint: round 1164 (loop script).

## Row 31 exit count
Clean rounds since last bug: 0 of 10. Last bug: 1151 (gram formatting, fixed). Render-only and gate-only rounds do not count.

## Status
All rows BUILT. None EXACT (Maestro not installed). Owner check pending: 20, 23, 26, 27, 32. Row 31 PARTIAL.

## Loop queue
- 1153 (running): ScanReviewCard slider 'g' suffix to food.gramsUnit (Jev rank 1, 91%). Real consistency bug.
- Then: NotificationSettingsList read; add.tsx slot encoding (park if no real bug).
- Nutrition day is Blocked. Skip it.
- Note: 1152 closed with no code change; the clamp was already correct.

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec 2026. Run one live scan and rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro. Set a +clerk_test E2E_EMAIL.
3. Apple, RevenueCat and hosted steps: OWNER_CHECKS_phase4.md.
4. Decide the project Prettier config.
5. Confirm the loop targets VeltAI, not the LumeAI working copy.
6. Decide: should a chip shown today block a Help rating of another feature until tomorrow?
7. Confirm 1135: custom targets are replaced if you go back to AI and then custom.
8. Decide: 'Reset to AI recommendation' keeps mode on Set my own. Should it switch to AI mode?
9. Confirm 1143 to 1151: + Add size limit; Quick add refuses 0 kcal; scan card, label scan and macro totals use formatNumber and formatDecimal.
10. Decide: scan review grams one decimal always (200.0 g) or whole grams (200 g).

## Closed (recent)
1152 no code change (multipliers already clamp). 1151 scan review grams use formatDecimal. 1150 rejected (8 steps). 1149 checkpoint green. 1143 to 1148 formatting, Quick add 0 kcal refusal, label scan totals, My dishes size check. 1140 and 1139 saved dish logs into the chosen meal. 1135 custom targets start from the recommendation. 1130 Help rating holds only its own feature.

## Blocked on Isa (do not retry)
- Scan review grams: one decimal (200.0 g) vs whole grams. Changed in 1151.
- Label scan English copy: 'labelScan.totalMacros' has no space before g.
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
- savedMeals.logName es and fr (English fallback until approved).
- Goals custom mode and targets not persisted (Phase 1 row 13).
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT; onboarding answers cleared on sign in; pins expo 56.0.24 and expo-router 56.2.22; unsent food names in Keychain after sign out; same-day notifications after late permission; sign out with unsaved gym ticks.

## Spotted, not fixed
SaveFood saves before server confirms. Scan card cannot explain over-limit. 403 on covered ai-consent shows Allow. Lint import rules. expo export. Duplicates: two useApi hooks, four units files. Recipe kcal Math.round, no separator over 999 (RecipesList.tsx line 160). Plan uses UTC when zone unreadable. Half-down rounding (1.15 kg shows 1.1). Unused key settings.accountDetails.savedOffline. Notification tests under src/lib/notifications belong in src/__tests__. Secrets scan flags TOKEN literals. Number bar whole mode turns 12.5 into 125. Percent field caps at 100. Quiet hours steppers do not wrap past midnight. Two refused notification saves show two toasts. add.tsx slot not URL-encoded (harmless). My dishes grams and protein not formatted. + Add no double tap guard. Label scan per-serving kcal box uses raw String(Math.round()). src/app/food/saved.tsx keeps its own meal slot list instead of the shared one in mappers.

## Parked
Row 23 simulator runs (Maestro). Nested RN-screens dedupe. Energy card error flag. Scan pipeline hunt. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. Saved food and streak freezes bypass queue. 49 id::text queries. Always-failing edit retries silently. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa). Quiet hours carry-over on account switch. Router.push not cleared in measurements.render.test.tsx. productName.test.ts fails on partial 'lumo' text. Skeleton render tests use a stand-in. Custom Goals targets not saved.

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female). Goals refuses below floor, never raises; above 10,000 refused. Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Grams one decimal, calories whole. Goals and onboarding numbers whole only. Support address in src/lib/config/support.ts. Prettier revert chosen (no config). Refused input saves nothing. A mailto link never reports sent. Help rating sets only the rated feature's 30 day hold. Feedback daily limit applies only to unasked prompts. Goals custom targets start from server recommendation. Quick add never logs 0 kcal (needs Isa). My dishes + Add checks entry limit (needs Isa). 1152: no code change, clamp already correct. 1153: scan card 'g' suffix chosen over notification read (Jev rank 1 at 91%, real consistency bug, no reason to override). Jev advisory only; never ask.

Gotchas: Node 22 at ~/.nvm/versions/node/v22.23.5/bin. jest --ci only, inside perl alarm. Timezone Adelaide. Read the branch from .git/HEAD; never run git. Do not run prettier --write. Go DB: postgres://localhost:5432/lume_test_local?sslmode=disable.