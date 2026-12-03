# Lume Loop Notes: Phase 4 (round 1136, RUNNING)
Goal: every row BUILT or EXACT and soak exit met. Branch loop/phase4 only. Never push, merge, switch or run git. Owner steps: OWNER_CHECKS_phase4.md.
Prompt limit: keep prompts to 5 steps (the loop rejects more). Up to 3 screens of one kind. One follow-up per flagged task. No ask.

## Checkpoint counts
Last recorded gate: round 1121, 508 suites, 4604 tests, 10 snapshots, tsc 0. Go -race 49 packages ok. TestPG 101 run, 0 skipped.
Round 1135 added goalsSetOwnStartsFromRecommendation.render.test.tsx (1 suite, 2 tests). Round 1136 checkpoint records the actual totals.

## Row 31 exit count
Clean rounds since last bug: 0 of 10 (1135 found a bug; 1136 checkpoint pending).
Bug rounds: 1126 (servings French decimal), 1130 (Help rating held chip 24 h), 1132 (refused notification saves undid the wrong switch), 1135 (Goals custom targets seeded from generic profile; Reset used local calc, not server row).
No-bug rounds: 1124, 1125, 1127, 1131, 1134. Rename and render-only rounds (1113, 1116, 1128) do not count.

## Status
All rows BUILT. None EXACT (Maestro not installed). Owner check pending: 20, 23, 26, 27, 32. Row 31 PARTIAL.

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec 2026. Run one live scan, rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro, set a +clerk_test E2E_EMAIL.
3. Apple, RevenueCat and hosted steps: OWNER_CHECKS_phase4.md.
4. Decide the project Prettier config (OWNER_CHECKS).
5. Confirm the loop targets VeltAI or the LumeAI working copy.
6. Decide: should a chip shown today block a Help rating of another feature until tomorrow? (Pinned by feedbackRatingrender test.)
7. Confirm 1135 behaviour: custom targets edited in the same run are replaced if you go back to AI and then custom. Custom mode is local only.
8. Decide copy: 'Reset to AI recommendation' keeps mode on Set my own. Should it switch to AI mode?

## Loop queue
- 1136: full checkpoint (tsc and full Jest). No file changes.
- Then: one screen bug read per round. Maestro random runs when available.
- Parked candidates: double error toast on two refused saves (NotificationSettingsList); quiet-hours steppers stop at 23:45 and 00:00.

## Closed
1135 Goals custom targets start from the server recommendation; Reset uses serverGoals (store.ts, goals.tsx, render test, DECISIONS.md). 1134 full checkpoint green. 1132 notification settings: refused writes undo to the settings from before the first pending change. 1130 Help rating no longer holds the chip 24 h. 1128 units group renamed formatDecimal. 1126 servings French decimal. 1125 Log now screen reader label. 1119 support screen, gym Finish cardio duration, gym exercise picker Retry, onboarding and Goals numbers, create-path save, support address, cardio minutes, ParameterForm optional numbers, New York DST property file, reduced motion mock.

## Blocked on Isa (do not retry)
- Whole-number fields accept decimals (duration, cadence, steps, split, cardio ParameterForm). Macro grams and fibre have no maximum.
- Goals kJ range says kcal (needs new en string). Goals refuses junk with no message.
- Shared helpers need OK: wholeNumber, useSendOnce, number parser, date helpers, account switch hook, list hook, relativeTime vs ago, queue keys, screen parsers, export hook, support address, units helper.
- Nutrition day, mutations.ts:567 edit errors, dish save duplicates per tap.
- Typed numbers: reject, clamp or placeholder. Comma parsing. Dropped writes after direct switch (queue.ts). Macro split (deriveTargets.ts, derive.go). goals.source.
- Expo SDK 57; Clerk peers; nested react-native-screens; npm findings. Server limits (recipe log, saved foods, saved meals). Fibre nullable.
- Product: custom targets, goal mode, units persistence, typed 0 macros, pasted -5, energy failed read, kJ custom food kcal, chip vs Help rating, Reset label vs mode.
- Copy (es and fr off limits): consent, win back, leaving, paywall terms, retention, legal, FAQ, withdrawal notice, gym duration, signup placeholder.
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT; onboarding answers cleared on sign in; pins expo 56.0.24 and expo-router 56.2.22; unsent food names in Keychain after sign out; same-day notifications after late permission; sign out with unsaved gym ticks.
- Feedback 14a: 'Ask me for feedback' switch and 'don't ask again' chip; es and fr for 29 feedback strings and gymSession.durationRequired.
- Tooling and Apple: Retention access, sandbox, product IDs, push and HealthKit device steps, age rating, demo account, URLs, CI, E2E account, Maestro.
- Row 23 flows needing accounts; phase14Regression.test.ts:154 deletion; web/lib/site.ts support address; project Prettier config.
- savedMeals.logName es and fr (English fallback until approved).
- Goals custom mode and custom targets not persisted (Phase 1 row 13, 'saved as you type' is untrue).

## Spotted, not fixed
SaveFood saves before server confirms. Scan card cannot explain over-limit. 403 on covered ai-consent shows Allow. Lint import rules. expo export. Duplicates: two useApi hooks, four units files. Recipe kcal uses Math.round (no separator over 999). Plan uses UTC when zone unreadable. Half-down rounding (1.15 kg shows 1.1). Unused key settings.accountDetails.savedOffline. Notification tests under src/lib/notifications belong in src/__tests__. Secrets scan flags TOKEN literals. Number bar whole mode turns 12.5 into 125. Quiet-hours steppers stop at 23:45 and 00:00. Two refused saves show the error toast twice. Console noise (no failures). Percent field caps at 100.

## Parked
Row 23 simulator runs (Maestro). Nested RN-screens dedupe. Energy card error flag. Scan pipeline hunt. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. Saved food and streak freezes bypass queue. 49 id::text queries. Always-failing edit retries silently. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa). Quiet hours carry-over on account switch. router.push not cleared in measurements.render.test.tsx. productName.test.ts fails on partial 'lumo' text. Skeleton render tests use a stand-in.

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female); Goals refuses below floor, never raises; above 10,000 refused. Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Grams one decimal, calories whole. Goals and onboarding numbers whole only. Support address in src/lib/config/support.ts. Prettier revert chosen (no config). Refused input saves nothing rather than being clamped or rounded. A mailto link never reports whether the email was sent, so support feedback is never cleared. Help rating sets only the rated feature's 30 day hold (1130). Goals custom targets start from the server recommendation (1135). Jev risk 1.0 to 1.5 is advisory. Jev 'ask' not taken: no questions allowed.

Gotchas: Node 22 at ~/.nvm/versions/node/v22.23.5/bin. jest --ci only, inside perl alarm. Timezone Adelaide. Read the branch from .git/HEAD; never run git. Do not run prettier --write.