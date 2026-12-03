# Lume Loop Notes: Phase 4 (round 1198, RUNNING)
Goal: every row BUILT or EXACT and soak exit met. Branch loop/phase4 only. Never push, merge, switch or run git. Owner steps: OWNER_CHECKS_phase4.md.
Rules: branch check first (.git/HEAD), max 5 numbered steps, one component per prompt, English only (es and fr untouched), never action ask, never prettier --write, never jest -u. Flag rule: one follow-up per flagged task, then park.

## Checkpoint
Round 1191 green: tsc 0 errors, Jest 532 suites, 4662 tests, 10 snapshots. Next checkpoint: round 1205.

## Row 31 exit
Clean rounds since last bug: 0 of 10 (last bug 1193). Gate, render, pin, closing-check and sweep rounds do not count.

## Status
All rows BUILT, none EXACT (Maestro not installed). Owner checks pending: 20, 23, 26, 27, 32. Row 31 PARTIAL.

## Loop queue
- Now: 1198 create mode double tap pin for new-template (1197 follow-up, flag used).
- Then: ScanReviewCard act warning (scanReviewKcalFormat.render.test.tsx).
- Skip (Blocked): custom goals save, Food tab gram check, Nutrition day, typed numbers.

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec 2026. Run one live scan and rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro. Set a +clerk_test E2E_EMAIL.
3. Apple, RevenueCat and hosted steps: OWNER_CHECKS_phase4.md.
4. Decide the project Prettier config.
5. Confirm the loop targets VeltAI, not the LumeAI working copy.
6. Chip shown today blocks a Help rating of another feature until tomorrow?
7. Confirm 1135: custom targets are replaced if you go back to AI and then custom.
8. Reset to AI recommendation keeps mode on Set my own. Switch to AI mode?
9. Confirm 1143 to 1197 fixes and guards (+ Add limit, Quick add 0 kcal refusal, quiet hours wrap, cold anchors, double tap guards).
10. Grams: one decimal (250.0 g) or whole (250 g)?
11. Loop allows 5 steps per prompt, brief says 8. Which stands?
12. Quiet hours null: off, or editable from default?
13. es and fr text for notifications.saveFailed, settings.accountDetails.nameNotSaved, settings.privacyDetails.aiTurnOffNotSaved, or confirm English only.

## Closed (recent)
1197 gym new-template save double tap: ref guard added, edit mode pinned. 1196 feedback send double tap: already guarded and pinned. 1195 gym Finish double tap pin. 1194 custom food double tap: already pinned. 1193 new-recipe double tap save guard. 1191 checkpoint green. 1189 label scan save guard. 1188 quick add follow-up. 1187 + Add double tap guard. 1186 cold anchor sweep. 1185 nameNotSaved key. 1184 privacy not-saved key. 1183 notifications.saveFailed. 1171 quiet hours wrap. 1170 barcode Try again re-arms scanner. 1164 notification saves overlap fixed. 1130 Help rating holds only its own feature.

## Blocked on Isa (do not retry)
- Grams one decimal vs whole. Label scan English spacing before g.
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
- savedMeals.logName es and fr. Goals custom mode and targets not persisted.
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT; onboarding answers cleared on sign in; pins expo 56.0.24 and expo-router 56.2.22; unsent food names in Keychain after sign out; same-day notifications after late permission; sign out with unsaved gym ticks.

## Spotted, not fixed
- SaveFood saves before server confirms. Scan card cannot explain over-limit. 403 on covered ai-consent shows Allow. Lint import rules. expo export.
- Duplicates: two useApi hooks, four units files. Plan uses UTC when zone unreadable. Half-down rounding (1.15 kg shows 1.1).
- Unused key settings.accountDetails.savedOffline. Notification tests under src/lib/notifications belong in src/__tests__.
- Secrets scan flags TOKEN literals. Number bar whole mode turns 12.5 into 125. Percent field caps at 100.
- Label scan per-serving kcal raw rounding. SavedMealsList and RecipesList call overEntryLimit on own totals.
- Custom goals never saved. Quiet hours device only (no backend). Many files fail prettier --check.
- ScanReviewCard act warning, likely scanReviewKcalFormat.render.test.tsx.

## Parked
Row 23 simulator runs (Maestro). Nested RN-screens dedupe. Energy card error flag. Scan pipeline hunt. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. Saved food and streak freezes bypass queue. 49 id::text queries. Always-failing edit retries silently. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa). Quiet hours carry-over on account switch. Router.push not cleared in measurements.render.test.tsx. productName.test.ts fails on partial 'lumo' text. Skeleton render tests use a stand-in. Custom goals targets not saved. Quiet hours shape checks (store.ts 207). Create mode double tap: pin is the 1198 follow-up; if flagged again, park it here.

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female). Goals refuses below floor, never raises; above 10,000 refused. Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Grams one decimal, calories whole (pending item 10). Goals and onboarding numbers whole only. Support address in src/lib/config/support.ts. Prettier revert chosen (no config). Refused input saves nothing. A mailto link never reports sent. Help rating sets only the rated feature's 30 day hold. Feedback daily limit applies only to unasked prompts. Goals custom targets start from server recommendation. Quick add never logs 0 kcal (needs Isa). My dishes + Add checks entry limit (needs Isa). Jev ignored when it conflicts with the brief. Notification save: only last pending save decides undo (1164). Prompts: 5 numbered steps max, one component, branch check first (1175). Quiet hours steppers wrap (1171). 1187, 1189, 1193, 1197 count as bugs. 1190 to 1192, 1194 to 1196: pin or no-gap rounds, no app change. Double tap guard pattern: ref checked at handler start, set with setSaving, cleared on failed save.

Gotchas: Node 22 at ~/.nvm/versions/node/v22.23.5/bin. Jest --ci only, inside perl alarm, never -u. Timezone Adelaide. Read the branch from .git/HEAD; never run git. Do not run prettier --write. Prove each fix by restoring the old lines from a /tmp copy, then cmp. Same-tap double press: call the handler twice inside one act. Go DB: postgres://localhost:5432/lume_test_local?sslmode=disable.