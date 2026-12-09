# Lume Loop Notes: Phase 4 (round 402)

NOT FINISHED. Branch loop/phase4 only. Never use action ask. Never touch src/components/body or body3d. Never stop while a row is DIFFERENT or PARTIAL. No git commands by the manager. Prompts name the screen file exactly and have at most 8 numbered steps.

## Status
BUILT: 2e, 11, 14a, 36, 39, 40, 41, 42. Moved to body3d: 37, 38.
PARTIAL: 31 soak. Counter 0 of 10. Clean hunt adds 1. A new bug resets to 0.
Checkpoint 392: tsc 0; Jest 727 suites, 5,947 tests; Go race 50 packages ok.

## Owner checks (OWNER_CHECKS_phase4.md)
Device: rows 23, 40, 33, 11. Row 36 clay size. 14a chip steps. Gemini live check; rotate LUME_TEST_GEMINI_API_KEY; install Maestro; E2E_EMAIL and Clerk dev key; hosted migrations and lume.fit deploy. Row 41 Strava zip, WHOOP terms, Apple artwork licence. Row 39 manual entry default. Goals Recommended to Custom. Account name cap: Isa to confirm.

## Blocked on Isa (do not retry)
Scan calibration. Idempotency-Key, hosted unit migrations, log bounds, non-ASCII digits, minus sign, unknown units, whole-gram chips. Clerk, SDK 57, npm audit, nested screens. Streak for imports. Ask Lume 402 false no-answer. aiBrain 403 consent push. Label scan 402 router.back. App-wide double back. saveScannedItem row-ready check. Privacy AI switch on failed read. Saved meals servings choice. Unread queue. Deep links. Meal history back pill. Privacy Back with nothing behind. Food tab Retry hidden until read succeeds. Shared useEnergyRange missing-week check. Sex and target weight Continue gate. Row 31 nutrition first read shows 0. Week chart carbs/fibre per source. Subscription hook Try again loading and server lag after restore. Failed consent-date read. Preferences '—' for unknown diet or cuisine.

## Parked (post launch)
es and fr for figureLabel, figureLabelBack, accountDetails.loadFailed, appleHealthHint, Health purpose, poweredByStrava, kJ, dashboard kilojoule. 14a es and fr not required.
Duplicates: wholeNumber; new-day effect in five tabs; RecipesList and SavedMealsList; restore logic in three screens; three Gemini clients; queue key in 8 test files; isSessionExpired unused; expo-router mocks per file; cuisine.tsx image map.
Candidates: WeekEnergyCard i18n; 15 s launch wait; food pull to refresh blanks rows; WHOOP sessions no label; gym history capped at 200.
Other: refused delete no message; long-press Delete meal; recipe Retry 250 ms; calendar subtitle; Insights skeleton during consent; exercise history skeleton; muscles card vanishes; plan.tsx Synced N min stale, disconnect no confirm; connected apps buttons during retry; exercise-progress two issues; week footnote tie-break; malformed consent date Invalid Date; cuisine OptionCard no disabled look during save; no test that sheet stays open after a failed save; Restore Purchases row has no busy state; Apple Health switch can be flipped during permission prompt.
Account: read before a save can land after it (shared profile hook); worker exit warning (untraced).

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Custom goals saved per account with goal mode; cleared on sign-out, expiry, account switch and Reset.
Deletion: Clerk first; 404 means deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account.
Legal links open lume.fit. Manual entries win over Health samples. Health read off by default; steps read only. Strava logo in assets/brand/strava; no WHOOP file without Isa's terms.
Feedback: per-feature don't-ask in lume.feedbackDontAskAgain; sign-out clears it; server accepts only the 13 app feature keys.
Held rows stay visible during retry; skeleton only when nothing is held. Week chart uses weekSettled. Gym streak uses gymRead. Week footnote: largest remainder, sums to 100.
Account name: 50 char cap in app and server. Screen-only fixes; shared hooks unchanged.
Preferences: failed read with nothing held shows '—'; 'Not set' only after a successful empty read. While a diet or cuisine save runs, chips are disabled, the sheet cannot close, cuisine taps are ignored.
391, 394, 396, 397, 398, 400, 401: new bug resets counter to 0. 395, 399 (parked item, not a new bug): counter stays. Jev advisory only.

## Gotchas
nvm use 22; TZ Australia/Adelaide; Jest projects are node and render, put --ci straight after --selectProjects and the project names. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify.
Render tests in src/__tests__/render. hydrationErrorScreens needs literal 'loadError ?' in nutrition.tsx and 'gymError ?' in profile/index.tsx. Go test needs -count=1. New en-only keys go on ENGLISH_ONLY. allText throws on Today; use findAll. A mocked fetch that never settles triggers the worker exit warning. zsh aborts on unmatched globs; pass paths through xargs. Do not press a disabled button through its handler.

## Not fixed
Carbs floored at 0. Setting change during launch read can lose. First-try kill gap in runOrQueueSequence. addUnread replaces newer with older. Macros account change shows zeros. Training failed re-read at midnight. Today stale energy after failed refresh. Net plain hyphen (blocked). Shared useApi: older read can land after newer and drop a fresh rating. feedback.tsx router.back() after send (safe). delete-account.tsx navigation.goBack() (safe). privacy.tsx stale read after save (shared hook). Worker warning (untraced).

## Hunted, clean or fixed
integrations, subscription, feedback, account, privacy, preferences, scan-calibration, gym/exercise-progress, dashboard/plan, dashboard/nutrition, profile/index (streak notice).

## Loop log
392: checkpoint clean.
393: account.tsx named, no hunt ran.
394: feedback.tsx bug fixed. Counter 0.
395: account.tsx hunt clean. Counter 1.
396: 3 account.tsx bugs fixed. Counter 0.
397: privacy.tsx bug fixed. Counter 0.
398: preferences.tsx bug fixed ('—'). Counter 0.
399: preferences.tsx Try again notice fixed. Counter 0.
400: preferences.tsx sheet locked during save. Counter 0.
401: profile/index.tsx streak notice hides during retry, fixed with test. Counter 0 until reported.
402: checkpoint requested by loop (tsc and full app Jest, no changes). Counter unchanged until the report is read.