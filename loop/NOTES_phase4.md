# Lume Loop Notes: Phase 4 (round 321, 9 Dec 2026)

NOT FINISHED. Branch loop/phase4 only. Never use action ask. Never touch src/components/body. Never stop while any row is DIFFERENT or PARTIAL. Prompts: max 5 numbered steps, no git commands, say built and tested (never verified), work only on loop/phase4.

## Status
BUILT: 11 (owner check pending), 14a, 36, 39 (data only), 40, 41 (owner check pending), 42.
PARTIAL: 31 (soak). Moved to body3d: 37, 38.
Row 31 exit counter: loop script is the source of truth. Round 320 insights.tsx soak clean. The counter resets on any new app bug. Test-only fixes do not reset it.

## Next
1. Soak src/app/profile/privacy.tsx (AI switch pushes ai-consent: pushOnce, Back via closeOrFallback).
2. Soak src/app/food/history.tsx (day labels stale past midnight).
3. Any new app bug resets the counter.
4. Checkpoint (tsc and full Jest) after the soak set.
5. Queue storage key export after the exit rule.
6. Row 39 item 2 after Isa picks a weigh-in source. Row 41: official Strava Connect once Isa adds the file.
7. Stop only when the row 31 exit rule is met and no row is DIFFERENT or PARTIAL.

## Owner checks (OWNER_CHECKS_phase4.md)
Device: rows 23, 40, 33, 11 (HealthKit app ID, prebuild, new dev build). ios/ is stale: npx expo prebuild --clean.
14a device: chip steps, including keyboard over the note box.
Gemini live check; rotate LUME_TEST_GEMINI_API_KEY. Install Maestro. Set E2E_EMAIL and dev Clerk key. Hosted migrations and web deploy to lume.fit.
Row 41: Strava zip into assets/brand/strava; WHOOP terms and logo; Apple artwork licence.
Row 39: Isa picks weigh-in source; confirm bodyProgressInputs mapping.
Goals and Food: confirm decisions; Add custom food logs 100 g; one-tap + logs 100 g per tap.

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, non-ASCII digits, minus sign, unknown units, whole-gram chips. Owner: Clerk, SDK 57, npm audit, nested screens. Streak for imports.
Feedback: test edits, wording, paywall and trial allowlist, HealthKit with no chip, retention, 24-hour rule, Settings ratings vs don't-ask, sign-out clears don't-ask, scan check vs Ask switch.
Goals: kJ as fractional kcal; macros re-split on raise; raised notice wording; Set my own; reset toast.
Goals to Measurements: Back and Continue; return mode; Add your measurements opens onboarding?
Saved meals: servings choice when logging.
Analytics before purchase (402). Meals today on Macros (test.failing). First-try kill gap (268). Decision 9b. Unread queue 271 to 273. Quick add and gym session after deep link (277, 278). Meal history back pill (282).
feedback.tsx:82, leaving.tsx:120, delete-account.tsx:101 go back directly. Privacy AI switch on failed read: on (294).
Label scan 402 path (label-scan.tsx:150): router.back runs with the paywall. Keep, or close to Food tab?
App-wide double back (ai-consent Q, 310): one guard in closeOrFallback? Isa decides.
Shared aiBrain 403 path (aiBrain.ts:231) pushes AI consent with unguarded navigate.
AI query 402 (aiBrain.ts:220 to 223): hook returns '' so Ask Lume shows a false no-answer message and clears the question. Fix needs useAIQuery to return null on 402 plus a small screen change. Needs Isa's go-ahead.
saveScannedItem (scan.ts:495) does not check a row is still ready; shared helper, Isa decides.

## Parked (post launch)
es and fr for figureLabel, figureLabelBack, accountDetails.loadFailed, appleHealthHint, Health purpose text, poweredByStrava, kJ range wording. Row 11 purpose strings en only. 14a es and fr feedback strings not required.
Duplicates: wholeNumber; new-day effect in five tabs; RecipesList and SavedMealsList; restore logic in three screens; 0.453592 vs 0.45359237; three Gemini clients; saved dish edit from stale id (mutations.ts:897); queue key typed out in 8 test files; isSessionExpired unused; expo-router mocks per file; privacy.tsx double blank line (fix if still present).
Privacy Back with nothing behind lands on home. Quick add saves 'Quick add' in English (quick-add.tsx:70).
Candidates: Goals Recommended to Custom overwrites custom targets (goals.tsx:450); WeekEnergyCard i18n not reactive; launch waits 15 s on network.
Other: food pull to refresh blanks rows; profile edit allows empty name while loading; release shows No plan yet; WHOOP sessions have no label; gym history loads at most 200 sessions; offline sessions sit above newer server sessions until synced; history day labels fixed at read time; week strip month label from selected day, and one month for a week across two months.
Goals: target under 1,500 for male; switch off while targets load or fail; blank protein can leave carbs 0. Food: calories card shows 0 kcal when a day has only failed scans.
14a: follow-up step ignores duringAction; FeatureRatingForm ignores false from saveFeedbackPromptState; chip save does not wait before duringAction changes.
Refused delete removes the row with no message. Long-press Delete meal is hard to find. Saved dish edit from stale id: unsaveFood(item.id) in detail.tsx:338. New recipe: Retry keeps the error for the 250 ms debounce.
Insights: no skeleton while the consent check runs (treated as design).

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Custom target raised only in custom mode; macros re-split via deriveTargets (Isa to confirm). kJ kept unrounded as fractional kcal. resetGoalsToAi never zeros. Deletion: Clerk first; 404 = deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account. Blank measurements never produce targets. Legal links open lume.fit. Manual entries win over Health samples. Health read off by default; iOS does not report read denials. HealthKit bridge @kingstinct/react-native-healthkit 16.2.0; steps read only. Strava logo in assets/brand/strava; no WHOOP file without Isa's terms. bodyProgressInputs mapping is my choice (to confirm). New strings en only, listed in ENGLISH_ONLY. Jev advisory only.
Feedback: per-feature don't-ask in lume.feedbackDontAskAgain; sign-out clears it. npm run feedback writes FEEDBACK_SUMMARY.md (git ignored). Future times clamp to now. Thumbs up Send needs text; Skip sends no note. Server accepts only the 13 app feature keys. canRate keeps 30-day and 24-hour limits.
Use closeOrFallback for any close or back on a screen that can open with nothing behind it. Use pushOnce for router.push. Fix on the screen only; shared helpers stay unchanged. One-tap + logs 100 g per tap, by design.
Round 319: stale phase14Regression assertion changed to pushOnce (test-only).
Round 320: insights.tsx soak clean. Handover note 'Insights shows its title only while consent check runs' removed: title shows in both states, not a bug.

## Gotchas
nvm use 22; TZ Australia/Adelaide; Jest --ci; pass file lists through xargs. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. Render tests: src/__tests__/render/*.render.test.tsx. Add new hooks to src/lib/data/index.ts. Many tests mock expo-router locally: a new hook must go in each copy. Tests mocking expo-router need useFocusEffect. One screen per prompt. BSD sed has no \b; use perl. jest.mock factories may only use mock-prefixed variables. Property tests use pickFrom, not fast-check. Simulator reads return 401 in local dev auth. allText fails on history.tsx; use findAll. Network failures retried with real delays: use a 400 in tests. No git commands at all. Food tab is src/app/(tabs)/food.tsx. buttonWithTitle matches only a title prop.

## Not fixed
Carbs floored at 0. Strava and WHOOP imports do not count toward streak. Keyboard may cover feedback note box. DB allows any feature name; only server checks the list. Saved sessionCount negative or fractional accepted. Setting change during launch read can lose. First-try kill gap in runOrQueueSequence. addUnread replaces newer version with older when joining.

## Loop log
166 to 309: Rows 11, 41, 14a, Goals kJ, throttle, property tests, settings, double push fixes, Food, Calendar, Meal history, week strip, label and photo scanner Close fixes.
310, 312: soak clean. 311: ai-query double consent push fixed. 313: privacy.tsx double consent push fixed. 314: prompt rejected for 8 steps. 315: Food tab Save all double save fixed. 316: ai-consent.tsx soak clean. 317: ai-query.tsx soak clean; 402 hook issue parked for Isa. 318: checkpoint found 1 stale test failure (phase14Regression); no app bug. 319: test fix. 320: insights.tsx soak clean, no bug. 321: privacy.tsx soak prompt (in progress).