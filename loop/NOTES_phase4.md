# Lume Loop Notes: Phase 4 (round 444)

NOT FINISHED. Branch loop/phase4 only. Never use action ask. Never stop while a row is DIFFERENT or PARTIAL. No git by manager or Claude Code. Never touch src/components/body or body3D. Max 5 numbered steps and one screen or component per prompt. Every prompt names loop/phase4 and forbids git. Status words in capitals only in the status column.

## Status
Order (Isa, 8 Dec): 42, 36, 39, 41, then the custom-food hunt.
Row 42: BUILT (440).
Now: Row 36 (onboarding clay graphics), PARTIAL, round 444. Done: (c) cuisine.tsx reads CUISINE_OPTIONS images (443). Open: (a) trim the 20 PNGs with a Node zlib script (no installs), check _raw is git ignored and within 1.5 MB. Then 39, 41.
PARTIAL: 31 soak. Counter 0 of 10.
Last full checkpoint 439: tsc 0; Jest 740 suites, 5,993 tests pass. Go race 50 packages ok (431).

## Owner checks (OWNER_CHECKS_phase4.md)
Device: rows 23, 40, 33, 11. Row 36 clay size. Row 36: confirm reuse of OptionCard and CUISINE_OPTIONS instead of a new ClayGraphic. Row 36: assets/onboarding/_raw git ignored and in the 1.5 MB budget? 14a chip steps. Gemini live check; rotate LUME_TEST_GEMINI_API_KEY; install Maestro; E2E_EMAIL and Clerk dev key; hosted migrations and lume.fit deploy. Row 41 Strava zip, WHOOP terms, Apple artwork licence. Row 39 manual entry default. Goals Recommended to Custom. Account name cap and delete-account failure copy. food.macrosUnknownHint and food.energyUnknownHint wording. labelScan.figuresNeeded wording. Row 42 measurements. Row 42 custom food all-three-macros rule.

## Blocked on Isa (do not retry)
Scan calibration; Idempotency-Key; hosted unit migrations; log bounds; non-ASCII digits; minus sign; unknown units; whole-gram chips; Clerk; SDK 57; npm audit; nested screens; streak for imports; Ask Lume 402; aiBrain 403 consent push; label scan router.back; app-wide double back; saveScannedItem check; privacy AI switch; saved meals servings; unread queue; deep links; meal history back pill; privacy Back; food tab Retry; shared useEnergyRange week check; sex and target weight gate; week carbs and fibre per source; subscription Try again and restore lag; consent-date read; preferences dash wording; Energy This week versus Training; useGymRange held sessions at midnight; kcal on per 100 g lines when kJ chosen; one-tap plus double tap.

## Parked (post launch)
es and fr for figureLabel, figureLabelBack, accountDetails.loadFailed, appleHealthHint, Health purpose, poweredByStrava, kJ, dashboard kilojoule (14a es and fr not required).
Duplicates: wholeNumber; new-day effect in five tabs; RecipesList and SavedMealsList; restore logic in three screens; three Gemini clients; queue key in 8 test files; isSessionExpired unused; expo-router mocks per file.
Candidates: WeekEnergyCard i18n; 15 s launch wait; food pull to refresh blanks rows; WHOOP sessions no label; gym history capped at 200.
Screens: calories card hides when log read fails but rows held; dev-catalog hits without macros have add off; hero chart colours; net of 0 shows +0 kcal surplus; refused delete no message; long-press Delete meal; recipe Retry 250 ms; calendar subtitle; Insights skeleton during consent; exercise history skeleton; muscles card vanishes; plan.tsx stale Synced and no disconnect confirm; connected apps buttons during retry; week footnote tie-break; malformed consent date; cuisine OptionCard no disabled look; cuisine tiles draw their own layout, not OptionCard; no test that sheet stays open after failed save; Restore Purchases no busy state; Apple Health switch flips during prompt; delete account swipe back (by design); delete account toast copy; support feedback no length cap; winback bounces to Subscription when plan unknown; week breakdown rows no unit; detail sheet secondary save skips unknown figure check (low risk).
Goals: Reset to recommended shows done when nothing changed; weight progress skeleton during Try again.
Account: read before save can land after it; worker exit warning (untraced).
Label review: live total shows 0 kcal and 0 g while a field is blank; fibre starts at 0.

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Custom goals saved per account with goal mode; cleared on sign-out, expiry, account switch and Reset.
Deletion: Clerk first; 404 means deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account.
Legal links open lume.fit. Manual entries win over Health samples. Health read off by default; steps read only. Strava logo in assets/brand/strava; no WHOOP file without Isa's terms.
Feedback: per-feature don't-ask in lume.feedbackDontAskAgain; sign-out clears it; server accepts only the 13 app feature keys.
Held rows stay visible during retry; skeleton only when nothing is held. Week chart uses weekSettled. Gym streak uses gymRead. Week footnote: largest remainder, sums to 100.
Account name: 50 char cap in app and server. Screen-only fixes; shared hooks unchanged.
Preferences: failed read with nothing held shows dash; Not set only after a successful empty read. During a diet or cuisine save, chips disabled, sheet cannot close, cuisine taps ignored.
Unknown numbers with nothing held show a dash, never zero. Unknown energy, protein, carbs or fat never logs as 0. Test subjects may carry fake macros when testing energy alone.
Back actions inside a screen use closeOrFallback('/profile').
Row 36: no new ClayGraphic component; OptionCard image slot and CUISINE_OPTIONS are the shared pieces. Isa to confirm. Trimming via Node zlib (no installs; Pillow and ImageMagick not used). Row 36 stays PARTIAL until trim is done.
Loop limit: max 5 numbered steps and one screen or component per prompt.
Counter rule: a new bug resets to 0; a clean or checked hunt adds 1; checkpoints and close-outs do not change it. Jev advisory only.
Order: Isa's 8 Dec order (42, 36, 39, 41) comes before the custom-food hunt. Isa's taps outrank older notes.

## Gotchas
nvm use 22; TZ Australia/Adelaide. Jest projects: node and render; put --ci straight after --selectProjects. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. Render tests in src/__tests__/render. New en-only keys go on ENGLISH_ONLY. Use jest.spyOn(router, 'canGoBack'). A 500 is retried by the API client, so failing reads use 400. Pass test paths through xargs -0. Never use sed with && in a replacement. Never git stash. Any change to a detail sheet or form needs a full checkpoint, and sheetVariant.test.ts must still pass. allText() fails on the Food tab tree; use findAll.

## Not fixed
Carbs floored at 0. Setting change during launch read can lose. First-try kill gap in runOrQueueSequence. addUnread replaces newer with older. Macros account change shows zeros. Today stale energy after failed refresh. Net plain hyphen (blocked). Shared useApi: older read can land after newer. privacy.tsx stale read after save. Worker warning (untraced). Leaving: reason chips change during a send. Dev catalog hits without macros log 0 g through quick add. useGymRange midnight held sessions (shared, blocked). Energy: equal intake and burn coloured blue; net of 0 shows +0 kcal surplus.

## Hunted, clean or fixed
All profile screens, integrations, subscription, feedback, account, privacy, preferences, scan-calibration, gym/exercise-progress, dashboard/plan, dashboard/week, dashboard/training (fixed 418), energy.tsx (clean 419), dashboard/nutrition.tsx (fixed 421), food.tsx (fixed 424), food/detail.tsx (energy 425, macros 430), food tab quick-add (energy 426, macros 429), custom-food.tsx (fixed 435), label-scan.tsx (blank figures fixed 439).

## Loop log
414 to 436 summarised above. 437: prompt rejected. 438: rewritten; no change. 439: label scan blank figures fixed, full checkpoint green. 440: Row 42 close-out, BUILT. 441: Row 36 prompt rejected (8 steps, two screens). 442: Row 36 step 1 reported as reuse of OptionCard; no new component; row set PARTIAL. 443: cuisine map now reads CUISINE_OPTIONS; render test added; tsc 0; 11 tests pass. 444: trim step (a) prompt issued.

Counter: 0 of 10.