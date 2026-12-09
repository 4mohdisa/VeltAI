# Lume Loop Notes: Phase 4 (round 458)

NOT FINISHED. Branch loop/phase4 only. Never use action ask. Never stop while a row is DIFFERENT or PARTIAL. No git by manager or Claude Code. Never touch src/components/body or body figure code. Max 5 numbered steps and one screen or component per prompt.

## Status
Order (Isa, 8 Dec): 42, 36, 39, 41, custom-food hunt, soak.
- Row 42 BUILT. Row 36 BUILT, owner check pending.
- Row 39 BUILT with data, history and shared read. Round 457: held weigh-in rows survive a failed re-read (useWeightProgress only). Round 458 cleanup: lint fix in weightProgress.render.test.tsx, decide useWeighIns (delete if no app import).
- Row 41 after 39: Strava logo in assets/brand/strava; no WHOOP file without Isa's terms.
- PARTIAL: 31 soak. Counter 0 of 10.
- Last full checkpoint 456: tsc 0; Jest 742 suites, 6,023 tests pass. Go race 50 packages ok (uncached run).
- Tooling: CHECKPOINT_phase4.md is not git ignored.

## Owner checks (OWNER_CHECKS_phase4.md)
Device: rows 23, 40, 33, 11. Row 36 clay size and @2x/@3x shapes. 14a chip steps. Gemini live check; rotate LUME_TEST_GEMINI_API_KEY; install Maestro; E2E_EMAIL and Clerk dev key; hosted migrations and lume.fit deploy. Row 41 Strava zip, WHOOP terms, Apple artwork licence. Row 39 manual entry default, weightProgress name, single shared read, one notice on failed re-read (card only). Row 39 wording: Weigh-ins, No weigh-ins yet, Note (optional). Goals Recommended to Custom. Account name cap and delete-account failure copy. food.macrosUnknownHint and food.energyUnknownHint wording. labelScan.figuresNeeded wording. Row 42 measurements and all-three-macros rule. CHECKPOINT_phase4.md in .gitignore or not.

## Blocked on Isa (do not retry)
Scan calibration; Idempotency-Key; hosted unit migrations; log bounds; non-ASCII digits; minus sign; unknown units; whole-gram chips; Clerk; SDK 57; npm audit; nested screens; streak for imports; Ask Lume 402; aiBrain 403 consent push; label scan router.back; app-wide double back; saveScannedItem check; privacy AI switch; saved meals servings; unread queue; deep links; meal history back pill; privacy Back; food tab Retry; shared useEnergyRange week check; sex and target weight gate; week carbs and fibre per source; subscription Try again and restore lag; consent-date read; preferences dash wording; Energy This week versus Training; useGymRange held sessions at midnight; kcal on per 100 g lines when kJ chosen; one-tap plus double tap.

## Parked (post launch)
es and fr for figureLabel, figureLabelBack, accountDetails.loadFailed, appleHealthHint, Health purpose, poweredByStrava, kJ, dashboard kilojoule (14a es and fr not required).
Duplicates: wholeNumber; new-day effect in five tabs; RecipesList and SavedMealsList; restore logic in three screens; three Gemini clients; queue key in 8 test files; isSessionExpired unused; expo-router mocks per file.
Candidates: WeekEnergyCard i18n; 15 s launch wait; food pull to refresh blanks rows; WHOOP sessions no label; gym history capped at 200.
Screens: calories card hides when log read fails but rows held; net of 0 shows +0 kcal surplus; refused delete no message; long-press Delete meal; Insights skeleton during consent; exercise history skeleton; plan.tsx stale Synced; Restore Purchases no busy state; winback bounces when plan unknown.
Goals: Reset to recommended shows done when nothing changed; weight progress skeleton during Try again.
Weigh-ins: Your progress card loses its trend chart on a failed re-read (points empty in error state; keep chart through error). Failed weight read with Health samples shows error, not Health-only weight. 140 cap only in the input field. History has no year in dates and no limit on rows.
Account: read before save can land after it; worker exit warning (untraced).
Label review: live total shows 0 kcal and 0 g while a field is blank; fibre starts at 0. Label scan blanks save as 0 through typedFigure (lines 183 to 186): fix after Row 39 and 41.

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Custom goals saved per account with goal mode; cleared on sign-out, expiry, account switch and Reset.
Deletion: Clerk first; 404 means deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account.
Legal links open lume.fit. Manual entries win over Health samples. Health read off by default; steps read only.
Feedback: per-feature don't-ask in lume.feedbackDontAskAgain; sign-out clears it; server accepts only the 13 app feature keys.
Held rows stay visible during retry; skeleton only when nothing is held. Week chart uses weekSettled. Gym streak uses gymRead. Week footnote: largest remainder, sums to 100.
Account name: 50 char cap in app and server. Screen-only fixes; shared hooks unchanged (except useWeightProgress, approved for Row 39).
Preferences: failed read with nothing held shows dash; Not set only after a successful empty read. During a save, chips disabled, sheet cannot close, cuisine taps ignored.
Unknown numbers with nothing held show a dash, never zero. Unknown energy, protein, carbs or fat never logs as 0. Test subjects may carry fake macros when testing energy alone.
Back actions inside a screen use closeOrFallback('/profile').
Row 36: no new ClayGraphic; OptionCard image slot and CUISINE_OPTIONS are shared. PNG trim with per-row filter, zlib only. Size budget counts shipped files; _raw is skipped.
Row 39: weigh-in model in src/lib/data/weighIns.ts; progress hook useWeightProgress in weightProgress.ts (name kept, Isa to confirm; holds last good rows through a failed re-read, resets on account change). bodyProgressInputs unchanged. History uses the shared read, not useWeighIns.
Round 458: useWeighIns deleted only if no app file imports it (tests only otherwise kept). Lint fix in test Probe component only.
Loop limit: max 5 numbered steps and one screen or component per prompt.
Counter rule: a new bug resets to 0; a clean or checked hunt adds 1; checkpoints, close-outs, tooling fixes and feature steps do not change it. Jev advisory only.
Order: Isa's 8 Dec order (42, 36, 39, 41) comes before the custom-food hunt.

## Gotchas
nvm use 22; TZ Australia/Adelaide. Jest projects: node and render; put --ci straight after --selectProjects. Passing test paths with --selectProjects ran the whole suite. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. Render tests in src/__tests__/render. New en-only keys go on ENGLISH_ONLY; goals.logWeight and goals.weighIns are already spread there. Use jest.spyOn(router, 'canGoBack'). A 500 is retried by the API client, so failing reads use 400. Pass test paths through xargs -0. Never use sed with && in a replacement. Never git stash. Any change to a detail sheet or form needs a full checkpoint; sheetVariant.test.ts must still pass. allText() fails on the Food tab tree; use findAll. PARTIAL is not a status word in PHASE4_ROWS.md.

## Not fixed
Carbs floored at 0. Setting change during launch read can lose. First-try kill gap in runOrQueueSequence. addUnread replaces newer with older. Macros account change shows zeros. Today stale energy after failed refresh. Net plain hyphen (blocked). Shared useApi: older read can land after newer; a failed re-read drops held rows at the shared level (held rows handled in useWeightProgress only). privacy.tsx stale read after save. Leaving: reason chips change during a send. Dev catalog hits without macros log 0 g through quick add. Energy: equal intake and burn coloured blue; net of 0 shows +0 kcal surplus. CHECKPOINT_phase4.md not git ignored. 140 note cap in input only. Weigh-in history has no year and no row limit.

## Loop log
414 to 446: custom food, label scan, Row 42, Row 36 closed. 447: checkpoint, clean. 448 to 451: Row 39 steps 1 and 2. 452: full checkpoint clean. 453: Row 39 step 3. 454: checkpoint clean (741 suites, 6,017 tests). 455: Row 39 step 4 with the shared read. 456: full checkpoint clean (742 suites, 6,023 tests; Go 50 packages ok uncached). 457: held weigh-in rows on failed re-read done (render tests pass). 458: lint fix in weightProgress test, useWeighIns decision issued.

Counter: 0 of 10.