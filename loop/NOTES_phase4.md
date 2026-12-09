# Lume Loop Notes: Phase 4 (round 471)

NOT FINISHED. Branch loop/phase4 only. Never use action ask. Never stop while a row is DIFFERENT or PARTIAL. No git by manager or Claude Code. Never touch src/components/body or body figure code. Max 5 numbered steps and one screen or component per prompt.

## Status
- Rows 42, 36, 39, 41 BUILT. Rows 36 and 41 have owner checks pending.
- Row 31 soak PARTIAL. Counter 0 of 10 (round 470 bug reset it).
- Round 470: Health-only fallback added to useWeightProgress (readFailed and weighInsRead fields). Checked on Goals render tests only.
- Round 471: full checkpoint (tsc, full Jest, Go race) because the hook shape changed.

## Owner checks (OWNER_CHECKS_phase4.md)
See OWNER_CHECKS_phase4.md. Includes Row 41 Strava and WHOOP items, Row 39 wording and the two failure lines on a device, Goals 66 lb decision, custom food checks, Gemini live check, Maestro install, E2E account, hosted migrations.

## Blocked on Isa (do not retry)
Scan calibration; Idempotency-Key; hosted unit migrations; log bounds; non-ASCII digits; minus sign; unknown units; whole-gram chips; Clerk; SDK 57; npm audit; nested screens; streak for imports; Ask Lume 402; aiBrain 403 consent push; label scan router.back; app-wide double back; saveScannedItem check; privacy AI switch; saved meals servings; unread queue; deep links; meal history back pill; privacy Back; food tab Retry; shared useEnergyRange week check; sex and target weight gate; week carbs and fibre per source; subscription Try again and restore lag; consent-date read; preferences dash wording; Energy This week versus Training; useGymRange held sessions at midnight; kcal on per 100 g lines when kJ chosen; one-tap plus double tap; 66 lb lower bound.

## Parked (post launch)
es and fr for figureLabel, figureLabelBack, accountDetails.loadFailed, appleHealthHint, Health purpose, poweredByStrava, kJ, dashboard kilojoule.
Duplicates: wholeNumber; new-day effect in five tabs; RecipesList and SavedMealsList; restore logic in three screens; three Gemini clients; queue key in 8 test files; isSessionExpired unused; expo-router mocks per file.
Candidates: WeekEnergyCard i18n; 15 s launch wait; food pull to refresh blanks rows; WHOOP sessions no label; gym history capped at 200.
Screens: calories card hides when log read fails but rows held; net of 0 shows +0 kcal surplus; refused delete no message; long-press Delete meal; Insights skeleton during consent; exercise history skeleton; plan.tsx stale Synced; Restore Purchases no busy state; winback bounces when plan unknown.
Goals: Reset to recommended shows done when nothing changed.
Weigh-ins: 140 cap only in input; history has no year and no row limit; 661.4 lb accepted though message says 661 is highest.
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
Row 39: weigh-in model in src/lib/data/weighIns.ts; progress hook useWeightProgress in weightProgress.ts (Health-only fallback on failed first read, round 470). useWeighIns deleted round 458.
Row 41: Strava logo only until Isa's terms. No WHOOP or Apple artwork in the app.
Loop limit: max 5 numbered steps and one screen or component per prompt. Prompts name loop/phase4 and forbid branch changes, pushes and git.
Counter rule: a new bug resets to 0; a clean or checked hunt adds 1; checkpoints, close-outs, tooling or doc fixes and bug fixes do not change it. Jev advisory only.

## Gotchas
nvm use 22; TZ Australia/Adelaide. Jest projects: node and render; put --ci straight after --selectProjects. Passing test paths with --selectProjects runs the whole suite. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. New en-only keys go on ENGLISH_ONLY. A 500 is retried by the API client, so failing reads use 400. Never use sed with && in a replacement. Never git stash. Any change to a detail sheet or form needs a full checkpoint; sheetVariant.test.ts must pass. allText() fails on the Food tab tree; use findAll. Status column holds only DIFFERENT, PARTIAL, BUILT or EXACT.

## Not fixed
Carbs floored at 0. Setting change during launch read can lose. First-try kill gap in runOrQueueSequence. addUnread replaces newer with older. Macros account change shows zeros. Today stale energy after failed refresh. Shared useApi: older read can land after newer; a failed re-read drops held rows at the shared level. Leaving: reason chips change during a send. Dev catalog hits without macros log 0 g through quick add. Energy: equal intake and burn coloured blue; net of 0 shows +0 kcal surplus. CHECKPOINT_phase4.md is not git ignored. Gym day-change problem in useGymRange. The 140-character note limit is enforced by the input only. WHOOP sessions in gym history have no source label.

## Loop log
414 to 469: custom food, label scan, Rows 42, 36, 39, 41 built; checkpoints clean through round 469. 470: soak round 1 found and fixed the Goals Health-only first-load failure (counter reset). 471: full checkpoint (tsc, full Jest, Go race) after the hook shape change.

Next: full checkpoint result (round 471). Then soak round 2 on Goals weigh-ins (failed re-read after a good first read), label scan blank field save path, custom food, onboarding cuisine.
Counter: 0 of 10.