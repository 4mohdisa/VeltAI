# Lume Loop Notes: Phase 4 (round 496)

NOT FINISHED. Branch loop/phase4 only. Never use action ask. Never stop while any row in PHASE4_ROWS.md is DIFFERENT or PARTIAL. No git by manager or Claude Code. Never touch src/components/body or body figure code (37 and 38 are in body3d). Status column holds only DIFFERENT, PARTIAL, BUILT or EXACT.

## Status
- Row 42: BUILT (audited 492).
- Row 36: PARTIAL. Items 1, 3, 4 and reopened (b) done. Item 2 (trim and @2x/@3x sizes): 18 of 20 @3x files fail the size check in onboardingAssets.test.ts (committed, red). Needs Isa choice, see Owner checks. Notes still carry outdated REOPENED text (tidy later).
- Row 39: audit running (data only: weigh-ins and bodyProgressInputs).
- Row 41: audit pending (owner checks pending, code items audited anyway).
- Row 31 soak: PARTIAL. Counter 1 of 10.
- Last full checkpoint (489): tsc 0, Jest 742 suites, 6,054 tests, Go race 50 packages ok. The new size test will make the next full Jest run red until Row 36 is fixed.

## Next
- 496: Row 39 audit (data items, one step per item).
- Then Row 41 audit.
- Then a full checkpoint (expect the Row 36 size test to fail until Isa chooses).
- Then soak rounds to 10 of 10, then stop only if every row is BUILT or EXACT.

## Owner checks (OWNER_CHECKS_phase4.md)
Row 36 asset sizes: choose (a) re-export each @3x from the originals so the sizes are exact (needs originals for activity_very_active@2x and both cuisine_mediterranean files from MANIFEST.json), or (b) a tolerance in the size check (test change needs approval). Row 41 Strava and WHOOP (six). Row 39 wording and failure lines on device. Goals 66 lb. Three custom food. Gemini live label check (null for unread, untested). Maestro install. E2E account. Hosted migrations. Device look at Goals failure line and gym history logo. Native review of es and fr customFood.calorieError. Row 42 device check. Row 36 device check of @2x and @3x shapes.

## Blocked on Isa (do not retry)
Scan calibration; Idempotency-Key; hosted unit migrations; log bounds; non-ASCII digits; minus sign; unknown units; whole-gram chips; Clerk; SDK 57; npm audit; nested screens; streak for imports; Ask Lume 402; aiBrain 403 consent push; label scan router.back; app-wide double back; app-wide Continue double tap; saveScannedItem check; privacy AI switch; saved meals servings; unread queue; deep links; meal history back pill; privacy Back; food tab Retry; shared useEnergyRange week check; sex and target weight gate; week carbs and fibre per source; subscription Try again and restore lag; consent-date read; preferences dash wording; Energy This week versus Training; useGymRange held sessions at midnight; kcal on per 100 g lines when kJ chosen; one-tap plus double tap; 66 lb lower bound.

## Parked (post launch)
- Row 36 item 2: 18 asset size mismatches (see Owner checks). Each scale was trimmed on its own, so the @3x box does not scale; odd @2x heights cannot be exactly 1.5x. Re-export from originals once Isa chooses.
- es and fr for figureLabel, figureLabelBack, accountDetails.loadFailed, appleHealthHint, Health purpose, poweredByStrava, kJ, dashboard kilojoule.
- check-assets.mjs ignores assets/onboarding.
- Duplicates: wholeNumber; new-day effect in five tabs; RecipesList and SavedMealsList; restore logic in three screens; three Gemini clients; queue key in 8 test files; isSessionExpired unused; expo-router mocks per file.
- Candidates: WeekEnergyCard i18n; 15 s launch wait; food pull to refresh blanks rows; WHOOP sessions no label; gym history capped at 200.
- Screens: calories card hides when log read fails but rows held; net of 0 shows +0 kcal surplus; refused delete no message; long-press Delete meal; Insights skeleton during consent; exercise history skeleton; plan.tsx stale Synced; Restore Purchases no busy state; winback bounces when plan unknown; leaving same chip double tap counts once.
- Goals: Reset to recommended shows done when nothing changed.
- Weigh-ins: 140 cap only in input; history has no year and no row limit; 661.4 lb accepted.
- Account: read before save can land after it; worker exit warning (untraced).
- Custom food: unreadable fibre dropped silently (deliberate, tested); server refusal after sheet closes only logged in dev; name field has no length limit.
- Label scan: negative figure clamps to 0 and shows as read.

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Custom goals saved per account with goal mode; cleared on sign-out, expiry, account switch and Reset.
Deletion: Clerk first; 404 means deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account.
Legal links open lume.fit. Manual entries win over Health samples. Health read off by default; steps read only.
Feedback: per-feature don't-ask in lume.feedbackDontAskAgain; sign-out clears it; server accepts only the 13 app feature keys.
Held rows stay visible during retry; skeleton only when nothing is held. Week footnote: largest remainder, sums to 100.
Account name: 50 char cap in app and server.
Unknown numbers with nothing held show a dash, never zero. Unknown energy, protein, carbs or fat never logs as 0.
Back actions inside a screen use closeOrFallback('/profile'); custom food sheet keeps closeOrFallback('/(tabs)/food') (tested).
Label scan: live total shows a dash for blank or unreadable; Save blocked while energy, protein, carbs or fat is blank. Custom food: 0 kcal is a real value and saves.
Quick taps: callers that must not lose a tap rebuild from current list with toggleValue.
Counter rule: a new bug resets to 0; a clean or checked hunt adds 1; checkpoints, close-outs, tooling, doc fixes, row audits and bug fixes do not change it. Jev advisory only.
Live AI calls only in row 20 and the 30 a day budget.
493: Jev stop at 44% overridden: Rows 36, 39 and 41 are unverified.
494: Row 36 flagged partly done (one follow-up allowed). Jev run 87% agreed.
495: Row 36 follow-up test ran red (18 of 20 size mismatches). Flagged again, so the leftover is parked (rule 6) and the loop moved to Row 39.
496: Row 36 leftover parked. Jev said ask 81%; not used, because the next row is concrete and Jev cannot see it. Red size test kept, not skipped.

## Gotchas
nvm use 22; TZ Australia/Adelaide. Jest: --selectProjects render --ci before exact paths. Full run: no path args. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. Go needs -count=1. New en-only keys go on ENGLISH_ONLY. A 500 is retried by the API client, so failing reads use 400. Never use sed with && in a replacement. Never git stash. Detail sheet or form change needs a full checkpoint; sheetVariant.test.ts must pass (node project). allText() fails on Food tab tree; use findAll. Render trees hold duplicate nodes per chip; de-duplicate labels. Pass test paths directly, not in a multi-line variable. onboardingAssets.test.ts is in the node project.

## Not fixed
Carbs floored at 0. Setting change during launch read can lose. First-try kill gap in runOrQueueSequence. addUnread replaces newer with older. Macros account change shows zeros. Today stale energy after failed refresh. Shared useApi: older read can land after newer; failed re-read drops held rows at shared level. Dev catalog hits without macros log 0 g through quick add. Energy: equal intake and burn coloured blue. CHECKPOINT_phase4.md is not git ignored. Gym day-change problem in useGymRange. WHOOP sessions in gym history have no source label. 66 lb refused though message names 66 as minimum; 661.4 lb accepted. Label scan negative figure clamps to 0 and shows as read. Gemini null for unread not tested live. Onboarding Continue double tap pushes a step twice (app-wide, parked). Leaving: same chip tapped twice before redraw counts once. es and fr calorieError wording wants native check. Four other feedback chip test files not run after 487. FeatureRatingForm quick-tap drop not yet checked. Row 42 notes column still has outdated REOPENED text (tidy later). scripts/trimOnboardingPng.js exports nothing and trims the whole folder when loaded, so the size test cannot reuse its decoder.

## Loop log
414 to 469: custom food, label scan, Rows 42, 36, 39, 41 built; checkpoints clean through 469. 470 to 480: Goals fix, label scan blank and NaN fixes, custom food 0 kcal, nullable label figures. 481 to 484: quick-tap fixes (counter reset). 485: full checkpoint clean. 486: leaving chips, no change. 487: FeatureFeedbackChip quick-tap fix (counter reset). 488: FeatureRatingForm guard test, clean. 489: full checkpoint clean. 490 to 492: Row 42 audit, complete and clean. 493: Row 36 audit, set PARTIAL (item 2 untested). 494: Row 36 flagged partly done. 495: Row 36 size test added, 18 of 20 fail; parked. 496: Row 39 audit.

Counter: 1 of 10.