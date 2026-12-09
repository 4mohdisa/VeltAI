# Lume Loop Notes: Phase 4 (round 451)

NOT FINISHED. Branch loop/phase4 only. Never use action ask. Never stop while a row is DIFFERENT or PARTIAL. No git by manager or Claude Code. Never touch src/components/body or body figure code. Max 5 numbered steps and ONE screen or component per prompt (a prompt is rejected if it covers more).

## Status
Order (Isa, 8 Dec): 42, 36, 39, 41, custom-food hunt, soak.
- Row 42 BUILT (440). Row 36 BUILT (446), owner check pending.
- Row 39 in progress, data only. Step 1 (448): weighIns.ts, weightProgress.ts, 10 tests. Step 2 stopped twice (449, 450): card needs points, whole-trend change and refetch. Round 451: retry as one screen (goals.tsx) with the hook extended. Round 450 prompt was rejected for covering more than one screen.
- Row 41 after 39: Strava logo in assets/brand/strava; no WHOOP file without Isa's terms.
- PARTIAL: 31 soak. Counter 0 of 10.
- Last full checkpoint 447: tsc 0; Jest 740 suites, 5,994 tests pass. Go race 50 packages ok (431).

## Owner checks (OWNER_CHECKS_phase4.md)
Device: rows 23, 40, 33, 11. Row 36 clay size and @2x/@3x shapes. 14a chip steps. Gemini live check; rotate LUME_TEST_GEMINI_API_KEY; install Maestro; E2E_EMAIL and Clerk dev key; hosted migrations and lume.fit deploy. Row 41 Strava zip, WHOOP terms, Apple artwork licence. Row 39 manual entry default and confirm weightProgress name. Goals Recommended to Custom. Account name cap and delete-account failure copy. food.macrosUnknownHint and food.energyUnknownHint wording. labelScan.figuresNeeded wording. Row 42 measurements and all-three-macros rule.

## Blocked on Isa (do not retry)
Scan calibration; Idempotency-Key; hosted unit migrations; log bounds; non-ASCII digits; minus sign; unknown units; whole-gram chips; Clerk; SDK 57; npm audit; nested screens; streak for imports; Ask Lume 402; aiBrain 403 consent push; label scan router.back; app-wide double back; saveScannedItem check; privacy AI switch; saved meals servings; unread queue; deep links; meal history back pill; privacy Back; food tab Retry; shared useEnergyRange week check; sex and target weight gate; week carbs and fibre per source; subscription Try again and restore lag; consent-date read; preferences dash wording; Energy This week versus Training; useGymRange held sessions at midnight; kcal on per 100 g lines when kJ chosen; one-tap plus double tap.

## Parked (post launch)
es and fr for figureLabel, figureLabelBack, accountDetails.loadFailed, appleHealthHint, Health purpose, poweredByStrava, kJ, dashboard kilojoule (14a es and fr not required).
Duplicates: wholeNumber; new-day effect in five tabs; RecipesList and SavedMealsList; restore logic in three screens; three Gemini clients; queue key in 8 test files; isSessionExpired unused; expo-router mocks per file.
Candidates: WeekEnergyCard i18n; 15 s launch wait; food pull to refresh blanks rows; WHOOP sessions no label; gym history capped at 200.
Screens: calories card hides when log read fails but rows held; dev-catalog hits without macros have add off; net of 0 shows +0 kcal surplus; refused delete no message; long-press Delete meal; calendar subtitle; Insights skeleton during consent; exercise history skeleton; plan.tsx stale Synced and no disconnect confirm; cuisine OptionCard no disabled look; no test that sheet stays open after failed save; Restore Purchases no busy state; Apple Health switch flips during prompt; winback bounces to Subscription when plan unknown; detail sheet secondary save skips unknown figure check (low risk).
Goals: Reset to recommended shows done when nothing changed; weight progress skeleton during Try again.
Weigh-ins: Goals log weight has no note field (saveWeighIn note not on screen); failed weight read with Health samples shows error, not Health-only weight.
Account: read before save can land after it; worker exit warning (untraced).
Label review: live total shows 0 kcal and 0 g while a field is blank; fibre starts at 0. Label scan blanks save as 0 through typedFigure (lines 183 to 186): fix after Row 39 and 41.

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Custom goals saved per account with goal mode; cleared on sign-out, expiry, account switch and Reset.
Deletion: Clerk first; 404 means deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account.
Legal links open lume.fit. Manual entries win over Health samples. Health read off by default; steps read only.
Feedback: per-feature don't-ask in lume.feedbackDontAskAgain; sign-out clears it; server accepts only the 13 app feature keys.
Held rows stay visible during retry; skeleton only when nothing is held. Week chart uses weekSettled. Gym streak uses gymRead. Week footnote: largest remainder, sums to 100.
Account name: 50 char cap in app and server. Screen-only fixes; shared hooks unchanged.
Preferences: failed read with nothing held shows dash; Not set only after a successful empty read. During a save, chips disabled, sheet cannot close, cuisine taps ignored.
Unknown numbers with nothing held show a dash, never zero. Unknown energy, protein, carbs or fat never logs as 0. Test subjects may carry fake macros when testing energy alone.
Back actions inside a screen use closeOrFallback('/profile').
Row 36: no new ClayGraphic; OptionCard image slot and CUISINE_OPTIONS are shared. PNG trim with per-row filter, zlib only. Size budget counts shipped files; _raw is skipped.
Row 39: weigh-in model in src/lib/data/weighIns.ts; progress hook useWeightProgress in weightProgress.ts (name kept, Isa to confirm); bodyProgressInputs unchanged.
Round 450/451: hook extension approved (data only, card look unchanged). useWeightProgress returns points, whole-trend change (all time, no window), a weigh-in count and refetch on every state. Log weight calls that refetch; no second /api/body-weight read.
Round 451: rejected prompt (two areas) rewritten to one screen, goals.tsx, plus its data hook.
Loop limit: max 5 numbered steps and one screen or component per prompt.
Counter rule: a new bug resets to 0; a clean or checked hunt adds 1; checkpoints, close-outs, tooling fixes and feature steps do not change it. Jev advisory only.
Order: Isa's 8 Dec order (42, 36, 39, 41) comes before the custom-food hunt.

## Gotchas
nvm use 22; TZ Australia/Adelaide. Jest projects: node and render; put --ci straight after --selectProjects. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. Render tests in src/__tests__/render. New en-only keys go on ENGLISH_ONLY. Use jest.spyOn(router, 'canGoBack'). A 500 is retried by the API client, so failing reads use 400. Pass test paths through xargs -0. Never use sed with && in a replacement. Never git stash. Any change to a detail sheet or form needs a full checkpoint; sheetVariant.test.ts must still pass. allText() fails on the Food tab tree; use findAll.

## Not fixed
Carbs floored at 0. Setting change during launch read can lose. First-try kill gap in runOrQueueSequence. addUnread replaces newer with older. Macros account change shows zeros. Today stale energy after failed refresh. Net plain hyphen (blocked). Shared useApi: older read can land after newer. privacy.tsx stale read after save. Leaving: reason chips change during a send. Dev catalog hits without macros log 0 g through quick add. Energy: equal intake and burn coloured blue; net of 0 shows +0 kcal surplus.

## Loop log
414 to 436 summarised above. 437 to 446: custom food, label scan, Row 42 and Row 36 closed. 447: checkpoint, clean. 448: Row 39 step 1 (weigh-in and weight progress data, 10 tests). 449: Row 39 step 2 stopped (card needs hook fields). 450: step 2 retry with hook extension, rejected for covering two areas. 451: step 2 retry as one screen (goals.tsx plus its hook).

Counter: 0 of 10.