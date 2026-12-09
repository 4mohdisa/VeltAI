# Lume Loop Notes: Phase 4 (round 467)

NOT FINISHED. Branch loop/phase4 only. Never use action ask. Never stop while a row is DIFFERENT or PARTIAL. No git by manager or Claude Code. Never touch src/components/body or body figure code. Max 5 numbered steps and one screen or component per prompt.

## Status
- Row 42 BUILT. Row 36 BUILT, owner check pending. Row 39 BUILT.
- Row 41 DIFFERENT. Done: Strava logo on gym history (round 465). Missing: Powered by Strava file, Connect with Strava button, WHOOP files, Apple Health artwork. Plan: move these to OWNER_CHECKS_phase4.md next round, then set BUILT with owner check pending.
- Row 31 soak PARTIAL. Counter 0 of 10.
- Round 466 full checkpoint clean: tsc 0; Jest 742 suites, 6,029 tests; Go race 50 packages ok.
- Round 467: Goals Your progress card keeps trend chart on failed re-read (in progress).

## Owner checks (OWNER_CHECKS_phase4.md)
Device: rows 23, 40, 33, 11. Row 36 clay size and @2x/@3x shapes. 14a chip steps. Gemini live check; rotate LUME_TEST_GEMINI_API_KEY; install Maestro; E2E_EMAIL and Clerk dev key; hosted migrations and lume.fit deploy. Row 41: Powered by Strava file, Connect with Strava file, Strava licence and zip source, WHOOP terms, Apple artwork licence, gym history logo size beside Powered by Strava text. Row 39: wording (Weigh-ins, No weigh-ins yet, Note (optional)), manual entry default, single shared read. Goals Recommended to Custom. Account name cap and delete-account copy. food.macrosUnknownHint and energyUnknownHint wording. labelScan.figuresNeeded wording. Row 42 measurements and all-three-macros rule. Custom food: caloriesNeeded hint wording; kcal placeholder vs dash; Food tab fallback. Goals 66 lb: pick 67 lb message or accept 66 lb. CHECKPOINT_phase4.md in .gitignore or not.

## Blocked on Isa (do not retry)
Scan calibration; Idempotency-Key; hosted unit migrations; log bounds; non-ASCII digits; minus sign; unknown units; whole-gram chips; Clerk; SDK 57; npm audit; nested screens; streak for imports; Ask Lume 402; aiBrain 403 consent push; label scan router.back; app-wide double back; saveScannedItem check; privacy AI switch; saved meals servings; unread queue; deep links; meal history back pill; privacy Back; food tab Retry; shared useEnergyRange week check; sex and target weight gate; week carbs and fibre per source; subscription Try again and restore lag; consent-date read; preferences dash wording; Energy This week versus Training; useGymRange held sessions at midnight; kcal on per 100 g lines when kJ chosen; one-tap plus double tap; 66 lb lower bound.

## Parked (post launch)
es and fr for figureLabel, figureLabelBack, accountDetails.loadFailed, appleHealthHint, Health purpose, poweredByStrava, kJ, dashboard kilojoule.
Duplicates: wholeNumber; new-day effect in five tabs; RecipesList and SavedMealsList; restore logic in three screens; three Gemini clients; queue key in 8 test files; isSessionExpired unused; expo-router mocks per file.
Candidates: WeekEnergyCard i18n; 15 s launch wait; food pull to refresh blanks rows; WHOOP sessions no label; gym history capped at 200.
Screens: calories card hides when log read fails but rows held; net of 0 shows +0 kcal surplus; refused delete no message; long-press Delete meal; Insights skeleton during consent; exercise history skeleton; plan.tsx stale Synced; Restore Purchases no busy state; winback bounces when plan unknown.
Goals: Reset to recommended shows done when nothing changed; weight progress skeleton during Try again. (Trend chart on failed re-read: in progress round 467.)
Weigh-ins: failed weight read with Health samples shows error, not Health-only weight; 140 cap only in input; history has no year and no row limit; 661.4 lb accepted though message says 661 is highest.
Account: read before save can land after it; worker exit warning (untraced).
Label review: live total shows 0 kcal and 0 g while a field is blank; fibre starts at 0. Label scan blanks save as 0 through typedFigure (lines 183 to 186): fix after Rows 39 and 41.
Custom food: unreadable fibre text dropped silently (deliberate, tested); 0 kcal cannot save as custom food while label scan accepts 0; server refusal after sheet closes only logged in dev; name field has no length limit.

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Custom goals saved per account with goal mode; cleared on sign-out, expiry, account switch and Reset.
Deletion: Clerk first; 404 means deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account.
Legal links open lume.fit. Manual entries win over Health samples. Health read off by default; steps read only.
Feedback: per-feature don't-ask in lume.feedbackDontAskAgain; sign-out clears it; server accepts only the 13 app feature keys.
Held rows stay visible during retry; skeleton only when nothing is held. Week footnote: largest remainder, sums to 100.
Account name: 50 char cap in app and server.
Preferences: failed read with nothing held shows dash; Not set only after a successful empty read.
Unknown numbers with nothing held show a dash, never zero. Unknown energy, protein, carbs or fat never logs as 0.
Back actions inside a screen use closeOrFallback('/profile'); custom food sheet keeps closeOrFallback('/(tabs)/food') (tested).
Row 36: no new ClayGraphic; OptionCard image slot and CUISINE_OPTIONS are shared.
Row 39: weigh-in model in src/lib/data/weighIns.ts; progress hook useWeightProgress in weightProgress.ts. useWeighIns deleted round 458.
Row 41: Strava logo only until Isa's terms. No WHOOP or Apple artwork. Round 467: remaining Row 41 items move to OWNER_CHECKS, row to BUILT with owner check pending.
Loop limit: max 5 numbered steps and one screen or component per prompt. Prompts name loop/phase4 and forbid branch changes, pushes and git.
Counter rule: a new bug resets to 0; a clean or checked hunt adds 1; checkpoints, close-outs, tooling or doc fixes and bug fixes do not change it. Jev advisory only.

## Gotchas
nvm use 22; TZ Australia/Adelaide. Jest projects: node and render; put --ci straight after --selectProjects. Passing test paths with --selectProjects runs the whole suite. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. New en-only keys go on ENGLISH_ONLY (goals.logWeight and goals.weighIns already spread there). A 500 is retried by the API client, so failing reads use 400. Never use sed with && in a replacement. Never git stash. Any change to a detail sheet or form needs a full checkpoint; sheetVariant.test.ts must pass. allText() fails on the Food tab tree; use findAll. Status column holds only DIFFERENT, PARTIAL, BUILT or EXACT.

## Not fixed
Carbs floored at 0. Setting change during launch read can lose. First-try kill gap in runOrQueueSequence. addUnread replaces newer with older. Macros account change shows zeros. Today stale energy after failed refresh. Shared useApi: older read can land after newer; a failed re-read drops held rows at the shared level. Leaving: reason chips change during a send. Dev catalog hits without macros log 0 g through quick add. Energy: equal intake and burn coloured blue; net of 0 shows +0 kcal surplus. CHECKPOINT_phase4.md is not git ignored. Gym day-change problem in useGymRange. The 140-character note limit is enforced by the input only. WHOOP sessions in gym history have no source label.

## Loop log
414 to 446: custom food, label scan, Row 42, Row 36 closed. 447 to 451: Row 39 steps. 452 and 454: checkpoints clean. 455 to 457: Row 39 steps and held rows. 458: lint fix, useWeighIns deleted. 459: Row 41 steps 1 to 4 verified. 460: full checkpoint clean; Row 41 set DIFFERENT. 461: checkpoint clean. 462: custom food bug fixed; counter reset. 463: full checkpoint clean. 464: Goals and weigh-in hunt; 66 lb bound found and parked; counter reset to 0. 465: gym history Strava logo beside Powered by Strava text. 466: full checkpoint clean (tsc 0; Jest 742 suites, 6,029 tests; Go race 50 packages ok). 467: Goals trend chart on failed re-read (in progress).

Next: round 467 result. Then move Row 41 leftovers to OWNER_CHECKS and set Row 41 BUILT with owner check pending. Then full checkpoint, then soak rounds.
Counter: 0 of 10.