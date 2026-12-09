# Lume Loop Notes: Phase 4 (round 418)

NOT FINISHED. Branch loop/phase4 only. Never use action ask. Never touch src/components/body or body3d. Never stop while a row is DIFFERENT or PARTIAL. No git commands by the manager. Prompts: at most 5 numbered steps, up to 3 screens of one kind. Every prompt states the branch rule first. Never use the word 'verified' in reports: write 'checked' or 'built'.

## Status
BUILT: 2e, 11, 14a, 36, 39, 40, 41, 42. Moved to body3d: 37, 38.
PARTIAL: 31 soak. Counter 2 of 10. A new bug resets to 0.
Last checkpoint 414: tsc 0; Jest 732 suites, 5,967 tests. Go race 50 packages ok.

## Owner checks (OWNER_CHECKS_phase4.md)
Device: rows 23, 40, 33, 11. Row 36 clay size. 14a chip steps. Gemini live check; rotate LUME_TEST_GEMINI_API_KEY; install Maestro; E2E_EMAIL and Clerk dev key; hosted migrations and lume.fit deploy. Row 41 Strava zip, WHOOP terms, Apple artwork licence. Row 39 manual entry default. Goals Recommended to Custom. Account name cap and delete-account failure copy: Isa to confirm.

## Blocked on Isa (do not retry)
Scan calibration (approval). Idempotency-Key, hosted unit migrations, log bounds, non-ASCII digits, minus sign, unknown units, whole-gram chips. Clerk, SDK 57, npm audit, nested screens. Streak for imports. Ask Lume 402 false no-answer. aiBrain 403 consent push. Label scan 402 router.back. App-wide double back. saveScannedItem row-ready check. Privacy AI switch on failed read. Saved meals servings choice. Unread queue. Deep links. Meal history back pill. Privacy Back with nothing behind. Food tab Retry hidden until read succeeds. Shared useEnergyRange missing-week check. Sex and target weight Continue gate. Row 31 nutrition first read shows 0. Week chart carbs/fibre per source. Subscription hook Try again loading and server lag after restore. Failed consent-date read. Preferences dash for unknown diet or cuisine (wording call).

## Parked (post launch)
es and fr for figureLabel, figureLabelBack, accountDetails.loadFailed, appleHealthHint, Health purpose, poweredByStrava, kJ, dashboard kilojoule. 14a es and fr not required.
Duplicates: wholeNumber; new-day effect in five tabs; RecipesList and SavedMealsList; restore logic in three screens; three Gemini clients; queue key in 8 test files; isSessionExpired unused; expo-router mocks per file; cuisine.tsx image map.
Candidates: WeekEnergyCard i18n; 15 s launch wait; food pull to refresh blanks rows; WHOOP sessions no label; gym history capped at 200.
Other: refused delete no message; long-press Delete meal; recipe Retry 250 ms; calendar subtitle; Insights skeleton during consent; exercise history skeleton; muscles card vanishes; plan.tsx Synced N min stale, disconnect no confirm; connected apps buttons during retry; exercise-progress two issues; week footnote tie-break; malformed consent date Invalid Date; cuisine OptionCard no disabled look during save; no test that sheet stays open after a failed save; Restore Purchases row no busy state; Apple Health switch flips during permission prompt; delete account swipe back during a running delete (by design); delete account failure toast copy; support feedback box no length cap; header comment wording; winback bounces to Subscription when plan unknown (direct link only). Week breakdown rows show amounts without a unit (wording for Isa).
Goals: Reset to recommended shows done when nothing changed; weight progress skeleton during its own Try again.
Account: read before a save can land after it (shared profile hook); worker exit warning (untraced).

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Custom goals saved per account with goal mode; cleared on sign-out, expiry, account switch and Reset.
Deletion: Clerk first; 404 means deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account.
Legal links open lume.fit. Manual entries win over Health samples. Health read off by default; steps read only. Strava logo in assets/brand/strava; no WHOOP file without Isa's terms.
Feedback: per-feature don't-ask in lume.feedbackDontAskAgain; sign-out clears it; server accepts only the 13 app feature keys.
Held rows stay visible during retry; skeleton only when nothing is held. Week chart uses weekSettled. Gym streak uses gymRead. Week footnote: largest remainder, sums to 100.
Account name: 50 char cap in app and server. Screen-only fixes; shared hooks unchanged.
Preferences: failed read with nothing held shows dash; 'Not set' only after a successful empty read. While a diet or cuisine save runs, chips are disabled, the sheet cannot close, cuisine taps are ignored.
Back actions inside a screen use closeOrFallback('/profile') (405, 406, 412).
391, 394, 396, 397, 398, 400, 401, 405, 406, 410, 412: new bug resets counter to 0. 395, 399, 407, 408, 409, 413, 414, 416: clean or checked, counter +1. 417: checkpoint, counter unchanged. 418: hunt run started, counter unchanged until its report. Jev advisory only.

## Gotchas
nvm use 22; TZ Australia/Adelaide. Jest projects are node and render; put --ci straight after --selectProjects and the project names. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify.
Render tests in src/__tests__/render. hydrationErrorScreens needs literal 'loadError ?' in nutrition.tsx and '!gymLoading && gymError ?' in profile/index.tsx. Go test needs -count=1. New en-only keys go on ENGLISH_ONLY. allText throws on Today; use findAll. A mocked fetch that never settles triggers the worker exit warning. zsh aborts on unmatched globs; pass paths through xargs -0. Do not press a disabled button through its handler. The render setup mocks router; use jest.spyOn(router, 'canGoBack') to test 'nothing behind'. A 500 is retried by the API client, so failing reads in tests use 400.

## Not fixed
Carbs floored at 0. Setting change during launch read can lose. First-try kill gap in runOrQueueSequence. addUnread replaces newer with older. Macros account change shows zeros. Training failed re-read at midnight. Today stale energy after failed refresh. Net plain hyphen (blocked). Shared useApi: older read can land after newer and drop a fresh rating. privacy.tsx stale read after save (shared hook). Worker warning (untraced). Leaving: reason chips can change during a send (low impact).

## Hunted, clean or fixed
All profile screens hunted (goals fixed 410, leaving fixed 412, winback clean 413). integrations, subscription, feedback, account, privacy, preferences, scan-calibration, gym/exercise-progress, dashboard/plan, dashboard/nutrition, dashboard/week clean or fixed.
Next: dashboard/training.tsx hunt (round 418), then the other dashboard screens.

## Loop log
414: full checkpoint clean. 415: no hunt result recorded. 416: dashboard/week.tsx clean. 417: checkpoint clean (tsc and full app Jest, no edits). 418: training.tsx hunt sent.

Counter: 2 of 10.