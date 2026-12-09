# Lume Loop Notes: Phase 4 (round 432)

NOT FINISHED. Branch loop/phase4 only. Never use action ask. Never stop while a row is DIFFERENT or PARTIAL. No state-changing git by manager or Claude Code. Never touch src/components/body or body3d. One screen per hunt. Prompts max 8 steps.

## Status
REOPENED 8 Dec (Isa): 42, 36, 39, 41. Order: 42, 36, 39, 41.
BUILT (earlier notes): 2e, 11, 14a, 36, 39, 40, 41, 42 (42 under audit). Moved to body3d: 37, 38.
PARTIAL: 31 soak. Counter 0 of 10.
Last checkpoint 423: tsc 0; Jest 734 suites, 5,969 tests; Go race 50 packages ok.
Round 430: food/detail.tsx protein, carbs and fat guard.
Round 431: three test files fixed (foodDetailDoubleTap, foodDetailServingSave, sheetVariant). Full suite not rerun after them.
Round 432: checkpoint running (tsc, full Jest). Result pending.

## Owner checks (OWNER_CHECKS_phase4.md)
Device: rows 23, 40, 33, 11. Row 36 clay size. 14a chip steps. Gemini live check; rotate LUME_TEST_GEMINI_API_KEY; install Maestro; E2E_EMAIL and Clerk dev key; hosted migrations and lume.fit deploy. Row 41 Strava zip, WHOOP terms, Apple artwork licence. Row 39 manual entry default. Goals Recommended to Custom. Account name cap and delete-account failure copy. Confirm food.macrosUnknownHint wording ('Tap it to enter them' may be loose).

## Blocked on Isa (do not retry)
Scan calibration; Idempotency-Key; hosted unit migrations; log bounds; non-ASCII digits; minus sign; unknown units; whole-gram chips; Clerk; SDK 57; npm audit; nested screens; streak for imports; Ask Lume 402; aiBrain 403 consent push; label scan router.back; app-wide double back; saveScannedItem check; privacy AI switch; saved meals servings; unread queue; deep links; meal history back pill; privacy Back; food tab Retry; shared useEnergyRange week check; sex and target weight gate; week carbs and fibre per source; subscription Try again and restore lag; consent-date read; preferences dash wording; Energy 'This week' versus Training; useGymRange held sessions at midnight; kcal on per 100 g lines when kJ is chosen (app wide); one-tap plus double tap.

## Parked (post launch)
es and fr for figureLabel, figureLabelBack, accountDetails.loadFailed, appleHealthHint, Health purpose, poweredByStrava, kJ, dashboard kilojoule; 14a es and fr not required.
Duplicates: wholeNumber; new-day effect in five tabs; RecipesList and SavedMealsList; restore logic in three screens; three Gemini clients; queue key in 8 test files; isSessionExpired unused; expo-router mocks per file; cuisine.tsx image map.
Candidates: WeekEnergyCard i18n; 15 s launch wait; food pull to refresh blanks rows; WHOOP sessions no label; gym history capped at 200.
Food: calories card hides when log read fails but rows are held. Dev-catalog hits without macros have add turned off (430).
Energy: hero chart colours exact balance blue; net of 0 shows '+0 kcal surplus'.
Other: refused delete no message; long-press Delete meal; recipe Retry 250 ms; calendar subtitle; Insights skeleton during consent; exercise history skeleton; muscles card vanishes; plan.tsx stale Synced, no disconnect confirm; connected apps buttons during retry; exercise-progress two issues; week footnote tie-break; malformed consent date; cuisine OptionCard no disabled look; no test that sheet stays open after failed save; Restore Purchases no busy state; Apple Health switch flips during prompt; delete account swipe back (by design); delete account toast copy; support feedback no length cap; winback bounces to Subscription when plan unknown; week breakdown rows no unit; detail sheet secondary save to my dishes skips unknown figure check (low risk).
Goals: Reset to recommended shows done when nothing changed; weight progress skeleton during Try again.
Account: read before save can land after it; worker exit warning (untraced).

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Custom goals saved per account with goal mode; cleared on sign-out, expiry, account switch and Reset.
Deletion: Clerk first; 404 means deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account.
Legal links open lume.fit. Manual entries win over Health samples. Health read off by default; steps read only. Strava logo in assets/brand/strava; no WHOOP file without Isa's terms.
Feedback: per-feature don't-ask in lume.feedbackDontAskAgain; sign-out clears it; server accepts only the 13 app feature keys.
Held rows stay visible during retry; skeleton only when nothing is held. Week chart uses weekSettled. Gym streak uses gymRead. Week footnote: largest remainder, sums to 100.
Account name: 50 char cap in app and server. Screen-only fixes; shared hooks unchanged.
Preferences: failed read with nothing held shows dash; 'Not set' only after a successful empty read. While a diet or cuisine save runs, chips are disabled, sheet cannot close, cuisine taps ignored.
Unknown numbers with nothing held show a dash, never zero. Unknown energy, protein, carbs or fat on a food row, detail sheet or quick add never logs as 0 (426 to 431). Test subjects may carry fake macros when testing energy alone.
Back actions inside a screen use closeOrFallback('/profile').
Counter rule: a new bug resets to 0; a clean or checked hunt adds 1; checkpoints do not change it. Jev advisory only.

## Gotchas
nvm use 22; TZ Australia/Adelaide. Jest projects: node and render; put --ci straight after --selectProjects. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. Render tests in src/__tests__/render. New en-only keys go on ENGLISH_ONLY. Use jest.spyOn(router, 'canGoBack'). A 500 is retried by the API client, so failing reads use 400. Pass test paths through xargs -0; zsh aborts on unmatched globs. Never use sed with && in a replacement. Never git stash. Any change to a detail-sheet button must be checked against sheetVariant.test.ts.

## Not fixed
Carbs floored at 0. Setting change during launch read can lose. First-try kill gap in runOrQueueSequence. addUnread replaces newer with older. Macros account change shows zeros. Today stale energy after failed refresh. Net plain hyphen (blocked). Shared useApi: older read can land after newer. privacy.tsx stale read after save. Worker warning (untraced). Leaving: reason chips change during a send.

## Hunted, clean or fixed
All profile screens hunted. integrations, subscription, feedback, account, privacy, preferences, scan-calibration, gym/exercise-progress, dashboard/plan, dashboard/week clean or fixed. dashboard/training fixed 418. energy.tsx clean 419. dashboard/nutrition.tsx fixed 421. All five dashboard detail screens hunted. food.tsx fixed 424. food/detail.tsx energy fixed 425; protein, carbs, fat fixed 430. food tab quick-add energy fixed 426; protein, carbs, fat fixed 429.
Next: checkpoint 432 result. Then hunt src/app/food/custom-food.tsx. Then row 42 audit, row 36 audit, row 39 audit, row 41 audit, then the other tab screens.

## Loop log
414: full checkpoint clean. 415: no hunt result. 416: dashboard/week.tsx clean. 417: checkpoint clean. 418: training.tsx bug fixed (counter reset). 419: energy.tsx clean (counter 1). 420: nutrition prompt rejected (8 steps). 421: nutrition.tsx bug fixed (counter 0). 422: plan.tsx clean (counter 1). 423: checkpoint clean. 424: food.tsx bug fixed (counter 0). 425: food/detail.tsx bug fixed (counter 0). 426: quick-add energy fixed (counter 0). 427: row 42 audit prompt rejected (8 steps). 428: row 42 macros prompt rewritten to 5 steps. 429: quick-add protein, carbs, fat fixed (counter 0). 430: food/detail.tsx macros fixed (counter 0). 431: three test fixes after the 430 guard; full suite failed before them (3 tests). 432: checkpoint, tsc and full Jest, no file changes.

Counter: 0 of 10.