# Lume Loop Notes: Phase 4 (round 487)

NOT FINISHED. Branch loop/phase4 only. Never use action ask. Never stop while a row is DIFFERENT or PARTIAL. No git by manager or Claude Code. Never touch src/components/body or body figure code. Max 5 numbered steps, ONE screen or component per prompt. Rows say built or checked, never verified (Isa verifies).

## Status
- Rows 42, 36, 39, 41 BUILT (36 and 41 with owner checks pending).
- Row 31 soak PARTIAL. Counter 0 of 10.
- 485 full checkpoint clean: tsc 0, Jest 742 suites, 6,054 tests, Go race 50 packages ok.
- 486 leaving reason chips: clean, one test added, no code change.

## Next
- 487: soak on FeatureFeedbackChip.tsx (MultiSelectField, two quick taps).
- Then FeatureRatingForm.tsx.
- Then label scan after 478 and 479.
- Then a full checkpoint.

## Owner checks (OWNER_CHECKS_phase4.md)
Row 41 Strava and WHOOP (six). Row 39 wording and failure lines on device. Goals 66 lb. Three custom food. Gemini live label check (null for unread, untested). Maestro install. E2E account. Hosted migrations. Device look at Goals failure line and gym history logo. Native review of es and fr customFood.calorieError.

## Blocked on Isa (do not retry)
Scan calibration; Idempotency-Key; hosted unit migrations; log bounds; non-ASCII digits; minus sign; unknown units; whole-gram chips; Clerk; SDK 57; npm audit; nested screens; streak for imports; Ask Lume 402; aiBrain 403 consent push; label scan router.back; app-wide double back; app-wide Continue double tap; saveScannedItem check; privacy AI switch; saved meals servings; unread queue; deep links; meal history back pill; privacy Back; food tab Retry; shared useEnergyRange week check; sex and target weight gate; week carbs and fibre per source; subscription Try again and restore lag; consent-date read; preferences dash wording; Energy This week versus Training; useGymRange held sessions at midnight; kcal on per 100 g lines when kJ chosen; one-tap plus double tap; 66 lb lower bound.

## Parked (post launch)
- es and fr for figureLabel, figureLabelBack, accountDetails.loadFailed, appleHealthHint, Health purpose, poweredByStrava, kJ, dashboard kilojoule.
- Duplicates: wholeNumber; new-day effect in five tabs; RecipesList and SavedMealsList; restore logic in three screens; three Gemini clients; queue key in 8 test files; isSessionExpired unused; expo-router mocks per file.
- Candidates: WeekEnergyCard i18n; 15 s launch wait; food pull to refresh blanks rows; WHOOP sessions no label; gym history capped at 200.
- Screens: calories card hides when log read fails but rows held; net of 0 shows +0 kcal surplus; refused delete no message; long-press Delete meal; Insights skeleton during consent; exercise history skeleton; plan.tsx stale Synced; Restore Purchases no busy state; winback bounces when plan unknown; leaving screen double tap on same chip before redraw counts as one (harmless).
- Goals: Reset to recommended shows done when nothing changed.
- Weigh-ins: 140 cap only in input; history has no year and no row limit; 661.4 lb accepted.
- Account: read before save can land after it; worker exit warning (untraced).
- Custom food: unreadable fibre dropped silently (deliberate, tested); server refusal after sheet closes only logged in dev; name field has no length limit.
- Label scan: negative figure clamps to 0 and shows as read (decide: unread?).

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
Row 36: no new ClayGraphic; OptionCard image slot and CUISINE_OPTIONS shared.
Row 39: weigh-in model in src/lib/data/weighIns.ts; progress hook useWeightProgress in weightProgress.ts. useWeighIns deleted.
Row 41: Strava logo only until Isa's terms. No WHOOP or Apple artwork in the app.
Label scan: live total shows a dash for a blank or unreadable figure; Save blocked while energy, protein, carbs or fat is blank.
Custom food: 0 kcal is a real value and saves, matching label scan.
Label scan unknown figures nullable end to end (unknown-never-zero rule).
Food preferences diet and cuisine, and onboarding diet and cuisine: taps build from the current draft via toggleValue (481 to 484).
Loop limit: max 5 numbered steps, ONE screen or component per prompt. Prompts name loop/phase4 and forbid branch changes, pushes and git.
Counter rule: a new bug resets to 0; a clean or checked hunt adds 1; checkpoints, close-outs, tooling, doc fixes and bug fixes do not change it. Jev advisory only.
Loop note (487): rows and reports say built or checked, never verified.
Live AI calls only in row 20 and the 30 a day budget.

## Gotchas
nvm use 22; TZ Australia/Adelaide. Jest: --selectProjects render --ci before exact paths. Full run: no path args. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. Go needs -count=1. New en-only keys go on ENGLISH_ONLY. A 500 is retried by the API client, so failing reads use 400. Never use sed with && in a replacement. Never git stash. Any change to a detail sheet or form needs a full checkpoint; sheetVariant.test.ts must pass. allText() fails on the Food tab tree; use findAll. Status column holds only DIFFERENT, PARTIAL, BUILT or EXACT.

## Not fixed
Carbs floored at 0. Setting change during launch read can lose. First-try kill gap in runOrQueueSequence. addUnread replaces newer with older. Macros account change shows zeros. Today stale energy after failed refresh. Shared useApi: older read can land after newer; a failed re-read drops held rows at the shared level. Dev catalog hits without macros log 0 g through quick add. Energy: equal intake and burn coloured blue. CHECKPOINT_phase4.md is not git ignored. Gym day-change problem in useGymRange. WHOOP sessions in gym history have no source label. 66 lb refused though the message names 66 as minimum; 661.4 lb accepted. Label scan negative figure clamps to 0 and shows as read. Gemini null for unread not tested live. Onboarding Continue can push a step twice on a double tap (app-wide, parked). FeatureFeedbackChip and FeatureRatingForm MultiSelectField use: soak in rounds 487 and next.

## Loop log
414 to 469: custom food, label scan, Rows 42, 36, 39, 41 built; checkpoints clean through 469. 470: Goals Health-only first-load failure fixed. 471: full checkpoint clean. 472: label scan blank figures fixed. 473: custom food 0 kcal saves. 474: label scan NaN guard. 475: full checkpoint clean; label scan 0-for-unread bug found. 476: checkpoint clean. 477: rejected, split into 478 and 479. 478: backend label figures nullable. 479: app ScanLabelResult null figures, dash, Save blocked. 480: full checkpoint clean. 481: onboarding cuisine quick-tap bug fixed (counter reset to 0). 482: Food preferences cuisine quick-tap bug fixed. 483: diet picker quick-tap bug fixed via toggleValue (counter reset to 0). 484: onboarding diet quick-tap bug fixed, three render cases added (counter reset to 0). 485: full checkpoint clean. 486: leaving reason chips checked clean, one render test added, no code change. 487: FeatureFeedbackChip soak.

Counter: 0 of 10.