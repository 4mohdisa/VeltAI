# Lume Loop Notes: Phase 4 (round 1201, RUNNING)
Goal: every row BUILT or EXACT and soak exit met. Branch loop/phase4 only. Never push, merge, switch or run git. Owner steps: OWNER_CHECKS_phase4.md.
Rules: branch check first (.git/HEAD), max 5 numbered steps per prompt (loop limit), one component per prompt, English only (es and fr untouched), never action ask, never prettier --write, never jest -u. Flag rule: one follow-up per flagged task, then park.

## Checkpoint
Round 1191 green: tsc 0 errors, Jest 532 suites, 4662 tests, 10 snapshots. Round 1201 checkpoint is running now (gate round). Next scheduled checkpoint: round 1215.

## Row 31 exit
Clean rounds since last bug: 0 of 10 (last bug 1197). Gate, render, pin, closing-check and sweep rounds do not count.

## Status
All rows BUILT, none EXACT (Maestro not installed). Owner checks pending: 20, 23, 26, 27, 32. Row 31 PARTIAL.

## Loop queue
- Now: 1201 full checkpoint (tsc and whole Jest).
- Then: bug hunt on feedback send double tap (FeatureRatingForm.tsx, profile/feedback.tsx) and new-template canSave (reads saving state, not a ref).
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
9. Confirm 1143 to 1197 fixes and guards.
10. Grams: one decimal (250.0 g) or whole (250 g)?
11. Confirm 5 numbered steps per prompt (loop limit) or 8 (brief).
12. Quiet hours null: off, or editable from default?
13. es and fr text for notifications.saveFailed, settings.accountDetails.nameNotSaved, settings.privacyDetails.aiTurnOffNotSaved, or confirm English only.

## Closed (recent)
1200 quiet hours property test (seeded, 18 of 18, no app change). 1199 ScanReviewCard act warning fixed (test only). 1198 new-template double tap pin. 1197 gym new-template double tap guard. 1195 gym Finish pin. 1193 new-recipe save guard. 1191 checkpoint green. 1189 label scan save guard. 1187 + Add guard. 1171 quiet hours wrap. 1130 Help rating holds only its own feature.

## Blocked on Isa (do not retry)
- Grams one decimal vs whole. Label scan space before g.
- ParameterForm cardio whole fields accept decimals. Macro grams and fibre have no maximum.
- Goals: kJ range message says kcal, needs en string. Junk refused with no message.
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

## Parked
Row 23 simulator runs (Maestro). Stepper-wrap render test for quiet hours (1200 leftover, needs .render.test.tsx). store.ts:207 accepts malformed saved quiet hours (needs fallback choice, ties to item 12). Nested RN-screens dedupe. Energy card error flag. Scan pipeline hunt. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. Saved food and streak freezes bypass queue. 49 id::text queries. Always-failing edit retries silently. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa). Quiet hours carry-over on account switch. Router.push not cleared in measurements.render.test.tsx. productName.test.ts fails on partial 'lumo' text. Skeleton render tests use a stand-in. Custom goals targets not saved.

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female). Goals refuses below floor, never raises; above 10,000 refused. Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Grams one decimal, calories whole (pending item 10). Goals and onboarding numbers whole only. Support address in src/lib/config/support.ts. Prettier revert chosen (no config). Refused input saves nothing. A mailto link never reports sent. Help rating sets only the rated feature's 30 day hold. Feedback daily limit applies only to unasked prompts. Goals custom targets start from server recommendation. Quick add never logs 0 kcal (needs Isa). My dishes + Add checks entry limit (needs Isa). Jev ignored when it conflicts with the brief. Notification save: only last pending save decides undo (1164). Quiet hours steppers wrap (1171). 1187, 1189, 1193, 1197 count as bugs. 1190 to 1192, 1194 to 1196, 1198 to 1200: pin or no-gap rounds, no app change. Double tap guard pattern: ref checked at handler start, set with setSaving, cleared on failed save. 1199 and 1200 flags: treated as complete or parked leftovers. 1201: full checkpoint, 5 steps per prompt.

Gotchas: Node 22 at ~/.nvm/versions/node/v22.23.5/bin. Jest --ci only, inside perl alarm, never -u. Timezone Adelaide. Read the branch from .git/HEAD; never run git. Do not run prettier --write. Prove each fix by restoring the old lines from a /tmp copy, then cmp. Same-tap double press: call the handler twice inside one act. Go DB: postgres://localhost:5432/lume_test_local?sslmode=disable.