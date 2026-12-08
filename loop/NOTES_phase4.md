# Lume Loop Notes: Phase 4 (round 310, 9 Dec 2026)

NOT FINISHED. Branch loop/phase4 only. Never use action ask. Never touch src/components/body. Never stop while any row is DIFFERENT or PARTIAL. Prompts must say: work only on loop/phase4, no git commands. Max 5 numbered steps per prompt. Say built and tested, never verified (Isa verifies).

## Status
BUILT: 11 (owner check pending), 14a, 36, 39 (data only), 40, 41 (owner check pending), 42.
PARTIAL: 31 (soak). Moved to body3d: 37, 38.
Row 31 exit counter: 0 of 10 (round 309 found a bug in label-scan.tsx and reset it).

## Next
1. Round 310: read-only soak of src/app/ai-consent.tsx. Fix only if a bug is shown, with a failing render test first.
2. Then one soak screen per round: Food tab day list and calorie card. Any new bug resets the counter.
3. Queue storage key export after the exit rule (needs a src/lib round).
4. Row 39 item 2 after Isa picks a weigh-in source. Row 41: official Strava Connect once Isa adds the file.
5. Stop only when the row 31 exit rule is met and no row is DIFFERENT or PARTIAL.

## Owner checks (OWNER_CHECKS_phase4.md)
Device: rows 23, 40, 33, 11 (HealthKit: app ID, prebuild, new dev build, grant and deny). ios/ stale: npx expo prebuild --clean.
14a device: both chip steps, incl keyboard over note box.
Gemini live check; rotate LUME_TEST_GEMINI_API_KEY. Install Maestro. Set E2E_EMAIL and dev Clerk key. Hosted migrations and web deploy to lume.fit.
Row 41: Strava zip into assets/brand/strava; WHOOP terms and logo; Apple artwork licence.
Row 39: Isa picks weigh-in source; confirm bodyProgressInputs mapping.
Goals and Food: confirm decisions; Add custom food logs to chosen meal then clears it; one-tap + logs 100 g per tap.

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, non-ASCII digits, minus sign, unknown units, whole-gram chips. Owner: Clerk, SDK 57, npm audit, nested screens. Streak for imports.
Feedback: test edits, wording, paywall and trial allowlist, HealthKit with no chip, retention, 24-hour prompt rule, Settings ratings vs don't-ask, sign-out clears don't-ask, scan check vs Ask switch.
Goals: kJ as fractional kcal; macros re-split on raise; raised notice wording; Set my own; reset toast.
Goals to Measurements: Back and Continue; return mode; Add your measurements opens onboarding?
Saved meals: servings choice when logging (product question).
Analytics before purchase (402). Meals today on Macros (test.failing). First-try kill gap (268). Decision 9b. Unread queue 271 to 273. Quick add and gym session after deep link (277, 278). Meal history back pill (282). feedback.tsx:82, leaving.tsx:120, delete-account.tsx:101 go back directly. Privacy AI switch on failed read: on (294).
Label scan 402 path (label-scan.tsx:150): router.back runs with the paywall; with nothing behind it does nothing. Keep or close to Food tab before paywall?

## Parked (post launch)
es and fr for figureLabel, figureLabelBack, accountDetails.loadFailed, appleHealthHint, Health purpose text, poweredByStrava, kJ range wording. Row 11 purpose strings en only. 14a es and fr feedback strings not required.
Duplicates: wholeNumber; new-day effect in five tabs; RecipesList and SavedMealsList; restore logic in three screens; 0.453592 vs 0.45359237; three Gemini clients; saved dish edit from stale id (mutations.ts:897); queue key typed out in 8 test files; isSessionExpired unused; expo-router mocks per file; privacy.tsx double blank line.
Quick add saves 'Quick add' in English (quick-add.tsx:70). English only at launch.
Candidates: Goals Recommended to Custom overwrites custom targets (goals.tsx:450); WeekEnergyCard i18n not reactive; launch waits 15 s on network.
Other: food pull to refresh blanks rows; profile edit allows empty name while loading; release shows No plan yet; WHOOP sessions have no label; gym history loads at most 200 sessions; offline sessions sit above newer server sessions until synced; history day labels fixed at read time. Week strip month label from selected day (design question).
Goals: target under 1,500 for male; switch off while targets load or fail; blank protein can leave carbs 0. Food: calories card shows 0 kcal when a day has only failed scans.
14a: follow-up step ignores duringAction; FeatureRatingForm ignores false from saveFeedbackPromptState; chip save does not wait before duringAction changes.
Refused delete removes the row with no message. Long-press Delete meal is hard to find. Saved dish edit from stale id: unsaveFood(item.id) in detail.tsx:338.
New recipe: Retry keeps the error on screen for the 250 ms debounce before the skeleton (minor).
Saved meals: no servings choice when logging (product question, see Blocked).

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Custom target raised only in custom mode; macros re-split via deriveTargets (Isa to confirm). kJ kept unrounded as fractional kcal. resetGoalsToAi never zeros. Deletion: Clerk first; 404 = deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account. Blank measurements never produce targets. Legal links open lume.fit. Manual entries win over Health samples. Health read off by default; iOS does not report read denials. HealthKit bridge @kingstinct/react-native-healthkit 16.2.0; steps read only. Strava logo in assets/brand/strava; no WHOOP file without Isa's terms. bodyProgressInputs mapping is my choice (to confirm). New strings en only, listed in ENGLISH_ONLY. Jev advisory only.
Feedback: per-feature don't-ask in lume.feedbackDontAskAgain; sign-out clears it. npm run feedback writes FEEDBACK_SUMMARY.md (git ignored). Future times clamp to now. Thumbs up Send needs text; Skip sends no note. Server accepts only the 13 app feature keys. canRate keeps 30-day and 24-hour limits.
Rounds 275 to 277: history.tsx and calendar.tsx use closeOrFallback. quick-add.tsx and gym/session.tsx keep canGoBack branches (pinned).
Rounds 286 to 296: double pushes fixed with pushOnce (src/lib/nav.ts). Privacy AI row disabled with Checking while loading; failed read shows Retry.
Rounds 299 to 302: Calendar and Meal history full error only when no rows or dots held; useLoggedDays merges held days with server days. useFoodSearch tracks an answered state. One-tap + logs 100 g per tap, by design.
Round 305: New recipe Add to recipe double tap fixed with a ref guard in commitQty.
Round 306: RecipesList soak clean. Round 307: Saved meals list and My Meals soak clean.
Round 308: Add menu soak found photo-capture.tsx and barcode-scan.tsx Close and Not now calling router.back() directly. Fixed with closeOrFallback('/(tabs)/food'); render test addMenuScannerClose.render.test.tsx. Counter reset.
Round 309: label-scan.tsx Not now and Close used router.back() directly (replace-opened, nothing behind). Fixed with closeOrFallback('/(tabs)/food'); render test labelScanClose.render.test.tsx (2 cases). Counter reset to 0.

## Gotchas
nvm use 22; TZ Australia/Adelaide; Jest --ci. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. Render tests: src/__tests__/render/*.render.test.tsx. Add new hooks to src/lib/data/index.ts. Many tests mock expo-router locally: a new hook must go in each copy. One screen per prompt. BSD sed has no \b; use perl. jest.mock factories may only use mock-prefixed variables. Property tests use pickFrom, not fast-check. Simulator reads return 401 in local dev auth. Any screen opened with replace can have nothing behind it: use closeOrFallback for Close and back.

## Not fixed
Carbs floored at 0. Strava and WHOOP imports do not count toward streak. Keyboard may cover feedback note box. DB allows any feature name; only server checks the list. Saved sessionCount negative or fractional accepted. Setting change during launch read can lose. First-try kill gap in runOrQueueSequence. addUnread replaces newer version with older when joining.

## Loop log
166 to 301: Rows 11, 41, 14a, Goals kJ, throttle, property tests, settings, double push fixes, Food, Calendar, Meal history and week strip fixes.
302: Search flash fixed (useFoodSearch answered state).
304: Checkpoint green (tsc 0; Jest 690 suites, 5,842 tests, 10 snapshots).
305: New recipe soak found a double tap bug. Fixed. Counter reset.
306: RecipesList soak clean. Counter 1 of 10.
307: Saved meals list and My Meals soak clean. Counter 2 of 10.
308: Add menu soak found direct router.back() in photo and barcode scanners. Fixed, render test. Counter reset to 0.
309: label-scan.tsx soak found Not now and Close router.back() bug. Fixed, render test. Counter reset to 0.
310: ai-consent.tsx soak issued (read first, fix only if a bug is shown).