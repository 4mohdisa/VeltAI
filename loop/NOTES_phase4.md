# Lume Loop Notes: Phase 4 (round 399)

NOT FINISHED. Branch loop/phase4 only. Never use action ask. Never touch src/components/body or body3d work. Never stop while a row is DIFFERENT or PARTIAL. No git commands by the manager. Prompts: name the branch, at most 5 numbered steps (may be 8 per Isa's override). Jest: --ci straight after --selectProjects and project names.

## Status
BUILT: 2e, 11, 14a, 36, 39, 40, 41, 42 (owner checks pending where noted in OWNER_CHECKS_phase4.md).
Moved to body3d: 37, 38.
PARTIAL: 31 soak. Counter 0 of 10. A clean hunt adds 1; a new bug resets to 0.
Checkpoint 392 clean: tsc 0; Jest 727 suites, 5,947 tests; Go race 50 packages ok.

## Owner checks (OWNER_CHECKS_phase4.md)
Device: rows 23, 40, 33, 11 (HealthKit, prebuild --clean, new dev build). Row 36: clay size, Cuisines sheet scroll. 14a: chip steps, keyboard over note box, WeekStrip label wrap.
Gemini live check; rotate LUME_TEST_GEMINI_API_KEY; install Maestro; E2E_EMAIL and Clerk dev key; hosted migrations and lume.fit deploy.
Row 41: Strava zip, WHOOP terms and logo, Apple artwork licence. Row 39: manual entry default; bodyProgressInputs mapping.
Goals: Recommended to Custom keeps numbers, macros re-split, goal mode saved.
Account name cap 50 chars: Isa to confirm.

## Blocked on Isa (do not retry)
Scan calibration (380). Idempotency-Key, hosted unit migrations, log bounds, non-ASCII digits, minus sign, unknown units, whole-gram chips. Clerk, SDK 57, npm audit, nested screens. Streak for imports.
Ask Lume 402 false no-answer. aiBrain 403 consent push. Label scan 402 router.back. App-wide double back. saveScannedItem row-ready check. Privacy AI switch on failed read. Saved meals servings choice. Unread queue. Deep links. Meal history back pill. Privacy Back with nothing behind.
Food tab Retry: calories card and meal history stay hidden until a read succeeds. Shared useEnergyRange: missing-week check. Sex and target weight: Continue gate and press-to-reveal path. Row 31 nutrition: failed first read with nothing stored shows 0. Week chart stacking: carbs includes fibre for USDA rows only. Subscription (shared hook): Try again shows no loading when a record is held; server lags store after restore or purchase. Should a failed consent-date read show anything (privacy.tsx)? Preferences: is '—' right for an unknown diet or cuisine (398)?

## Parked (post launch)
es and fr for figureLabel, figureLabelBack, accountDetails.loadFailed, appleHealthHint, Health purpose, poweredByStrava, kJ, dashboard kilojoule. 14a es and fr feedback not required.
Duplicates: wholeNumber; new-day effect in five tabs; RecipesList and SavedMealsList; restore logic in three screens; three Gemini clients; queue key in 8 test files; isSessionExpired unused; expo-router mocks per file; cuisine.tsx image map.
Queue __resetForTests clears session subscribers.
Candidates: WeekEnergyCard i18n; 15 s launch wait on network; food pull to refresh blanks rows; WHOOP sessions no label; gym history capped at 200.
Other: refused delete no message; long-press Delete meal; recipe Retry 250 ms; calendar subtitle; Insights skeleton during consent; exercise history skeleton; muscles card vanishes; plan.tsx Synced N min stale and disconnect no confirm; connected apps buttons during retry; exercise-progress two issues; week footnote tie-break; malformed consent date shows Invalid Date (server does not send one).
Account: read started before a save can land after it (shared profile hook); worker exit warning in combined account and privacy run (untraced).

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Custom goals saved per account with goal mode; cleared on sign-out, expiry, account switch and Reset.
Deletion: Clerk first; 404 means deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account.
Legal links open lume.fit. Manual entries win over Health samples. Health read off by default; steps read only. Strava logo in assets/brand/strava; no WHOOP file without Isa's terms.
Feedback: per-feature don't-ask in lume.feedbackDontAskAgain; sign-out clears it; server accepts only the 13 app feature keys. Held list stays visible during a re-read after a rating.
Held rows stay visible during retry. Week chart uses weekSettled. Gym streak uses gymRead. Week footnote: largest remainder, sums to 100.
Account name: 50 char cap in app and server (PATCH /api/profile trims, refuses blank or over 50). Kept as a tested fix made outside the named file.
Privacy Try again on AI consent shows checking (397). Screen-only fixes; shared hooks unchanged.
Preferences: failed read with nothing held shows '—' for diet and cuisines; 'Not set' only after a successful empty read (398).
391, 394, 396, 397, 398: a new bug resets the soak counter to 0. 395: a clean hunt adds 1. Jev advisory only.

## Gotchas
nvm use 22; TZ Australia/Adelaide; put --ci straight after --selectProjects and project names; projects node and render. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify.
Render tests in src/__tests__/render. Source-text suites pin exact lines (hydrationErrorScreens needs literal 'loadError ?' in nutrition.tsx). go test needs -count=1. New en-only keys go on ENGLISH_ONLY. allText throws on Today; use findAll. A mocked fetch that never settles triggers the worker exit warning. zsh aborts on unmatched globs. Pass file paths through xargs. Do not press a disabled button through its handler in tests. Prompts name the screen file exactly (twice the wrong screen was named).

## Not fixed
Carbs floored at 0. Setting change during launch read can lose. First-try kill gap in runOrQueueSequence. addUnread replaces newer with older. Macros account change shows zeros. Training failed re-read at midnight. Today stale energy after failed refresh. Net plain hyphen (blocked). Worker warning (untraced).
Shared useApi: an older read can land after a newer one and drop a fresh rating (parked). feedback.tsx uses router.back() after send (safe today). delete-account.tsx Cancel uses navigation.goBack() (safe today). privacy.tsx: stale read after save (shared hook, parked).
Preferences: Try again on the load-failed notice stays up during a read (398, being fixed in 399).

## Loop log
392: checkpoint clean.
393: account.tsx named as hunt, no hunt ran. Counter unchanged.
394: hunt on feedback.tsx. Bug fixed. Counter 0.
395: hunt on account.tsx. No bug. Counter 1.
396: 3 bugs fixed on account.tsx. Counter 0.
397: hunt on privacy.tsx. Bug fixed. Counter 0.
398: preferences.tsx hunt. Bug fixed ('—' for failed read). Counter 0. Parked: notice stays up during retry.
399: preferences.tsx Try again notice fix issued (one file, strict list). Counter stays 0 until the result is reported.