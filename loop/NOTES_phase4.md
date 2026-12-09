# Lume Loop Notes: Phase 4 (round 502)

NOT FINISHED. Branch loop/phase4 only. Never use action ask. Never stop while any row in PHASE4_ROWS.md is DIFFERENT or PARTIAL. No git by manager or Claude Code. Never touch src/components/body or body figure code. One component or screen per prompt, max 5 numbered steps. Every prompt must name loop/phase4 and forbid branch changes.

## Status
- Row 42: BUILT (audited 492).
- Row 39: BUILT (497, data only). Server band 30 to 300 kg, note 140 chars. Device checks pending.
- Row 36: PARTIAL. Item 2 (@2x and @3x sizes): 18 of 20 @3x files fail onboardingAssets.test.ts (committed, red). Needs Isa choice.
- Row 41: BUILT with owner check pending (Strava, WHOOP). BrandIcon audit passed (499).
- Row 31 soak: PARTIAL. Counter 1 of 10 (501 result pending).
- Checkpoint 489: tsc 0, Jest 742 suites and 6,054 tests, Go race 50 packages ok.

## Next
- 502: FeatureRatingForm quick tap check (5 steps, prompt names loop/phase4).
- Full checkpoint after that check (Row 36 size test stays red until Isa chooses).
- Soak rounds to 10 of 10, then stop only if every row is BUILT or EXACT.

## Owner checks (OWNER_CHECKS_phase4.md)
Row 36: choose (a) re-export @3x from originals (needs activity_very_active@2x and both cuisine_mediterranean files from MANIFEST.json) or (b) size tolerance (test change needs approval). Row 41: Strava and WHOOP (six), Apple Health artwork licence. Row 39: wording and failure lines on device; Log weight in kg and lb on device; real Apple Health body mass read. Goals 66 lb. Three custom food. Gemini live label check. Maestro install. E2E account. Hosted migrations. Goals failure line and gym history logo on device. Native review of es and fr customFood.calorieError. Row 42 device check. Row 36 device check of @2x and @3x shapes.

## Blocked on Isa (do not retry)
Scan calibration; Idempotency-Key; hosted unit migrations; log bounds; non-ASCII digits; minus sign; unknown units; whole-gram chips; Clerk; SDK 57; npm audit; nested screens; streak for imports; Ask Lume 402; aiBrain 403 consent push; label scan router.back; app-wide double back and Continue double tap; saveScannedItem check; privacy AI switch; saved meals servings; unread queue; deep links; meal history back pill; privacy Back; food tab Retry; shared useEnergyRange week check; sex and target weight gate; week carbs and fibre per source; subscription Try again and restore lag; consent-date read; preferences dash wording; Energy This week versus Training; useGymRange held sessions at midnight; kcal on per 100 g lines when kJ chosen; one-tap plus double tap; 66 lb lower bound.

## Parked (post launch)
- Row 36 item 2 sizes (above). check-assets.mjs ignores assets/onboarding.
- es and fr for figureLabel, figureLabelBack, accountDetails.loadFailed, appleHealthHint, Health purpose, poweredByStrava, kJ, dashboard kilojoule.
- Duplicates: wholeNumber; new-day effect in five tabs; RecipesList and SavedMealsList; restore logic in three screens; three Gemini clients; queue key in 8 test files; isSessionExpired unused; expo-router mocks per file.
- No shared icon size token; each caller picks logo height.
- Candidates: WeekEnergyCard i18n; 15 s launch wait; food pull to refresh blanks rows; WHOOP sessions no label; gym history capped at 200.
- Weigh-ins: server accepts future date; stored rows outside band read back; useBodyWeight treats non lb unit as kg; 661.4 lb accepted in app.
- Screens: calories card hides on failed read with held rows; net 0 shows +0 kcal; refused delete no message; long-press Delete meal; Insights skeleton during consent; exercise history skeleton; plan.tsx stale Synced; Restore Purchases no busy state; winback bounces when plan unknown; leaving same chip double tap counts once.
- Goals: Reset to recommended shows done when nothing changed.
- Account: read before save can land after it; worker exit warning (untraced).
- Custom food: unreadable fibre dropped silently; server refusal after sheet closes only logged in dev; name has no length limit.
- Label scan: negative figure clamps to 0 and shows as read; new label prompt untested against live Gemini.

## Decisions
Calorie floor 1500 (1200 female); target raised, never lowered, on sex change. Custom goals per account; cleared on sign-out, expiry, account switch, Reset. Deletion: Clerk first; 404 means deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account. Legal links open lume.fit. Manual entries win over Health. Health read off by default; steps read only. Feedback: lume.feedbackDontAskAgain; sign-out clears; server accepts only 13 app feature keys. Held rows stay visible during retry; skeleton only when nothing is held. Week footnote: largest remainder, sums to 100. Account name 50 char cap. Unknown numbers with nothing held show a dash, never zero. Back inside a screen: closeOrFallback('/profile'); custom food sheet closeOrFallback('/(tabs)/food'). Label scan: blank total shows dash; Save blocked while energy, protein, carbs or fat blank. Custom food 0 kcal saves. Quick taps: callers that must not lose a tap rebuild from current list with toggleValue. Body weight band 30 to 300 kg; note 140 chars. Counter: a new bug resets to 0; a clean or checked hunt adds 1; checkpoints, close-outs, tooling, doc fixes, row audits and bug fixes do not change it. Jev advisory only. Live AI calls only in row 20, 30 a day. 493 Jev stop overridden (Rows 36, 39, 41 unverified). 501 prompt rejected (no loop/phase4 branch rule); 502 rewrite names the branch and forbids branch changes.

## Gotchas
nvm use 22; TZ Australia/Adelaide. Jest: --selectProjects render --ci before exact paths; full run has no path args. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. Go needs -count=1. New en-only keys go on ENGLISH_ONLY. A 500 is retried by the client, so failing reads use 400. Never sed with && in a replacement. Never git stash. Detail sheet or form change needs a full checkpoint; sheetVariant.test.ts must pass (node project). allText() fails on Food tab tree; use findAll. Render trees duplicate nodes per chip. Pass test paths directly; zsh does not split multi-line variables. onboardingAssets.test.ts is node project.

## Not fixed
Carbs floored at 0. Setting change during launch read can lose. First-try kill gap in runOrQueueSequence. addUnread replaces newer with older. Macros account change shows zeros. Shared useApi: older read can land after newer; failed re-read drops held rows. Dev catalog hits without macros log 0 g through quick add. Energy: equal intake and burn coloured blue. CHECKPOINT_phase4.md not git ignored. Gym day change in useGymRange. WHOOP sessions no source label. 66 lb refused though message names 66 as minimum; 661.4 accepted. Gemini null for unread untested live. es and fr calorieError wording. Four feedback chip test files not run after 487 (full checkpoint runs them). FeatureRatingForm quick tap check: 502. Row 42 and Row 36 notes columns have outdated REOPENED text. scripts/trimOnboardingPng.js exports nothing and trims the whole folder on load. Server weigh-in future date accepted; new server band needs release before a hosted deploy. Label scan: a new label prompt untested live.

## Loop log
414 to 469: custom food, label scan, Rows 42, 36, 39, 41 built. 470 to 488: Goals, label scan, custom food, quick-tap fixes. 485 and 489: full checkpoints clean. 490 to 492: Row 42 audit. 493 to 496: Row 36 audit, flagged, parked. 497: Row 39 BUILT. 498: prompt rejected (two screens). 499: Row 41 BrandIcon audit, no code change. 500: prompt rejected (7 steps). 501: prompt rejected (did not name loop/phase4). 502: FeatureRatingForm quick tap check (5 steps).

Counter: 1 of 10 (pending the 502 result).