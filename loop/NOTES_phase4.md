# Lume Loop Notes: Phase 4 (reopened 8 Dec 2026)

NOT FINISHED. Never stop while any row is DIFFERENT or PARTIAL. BUILT only when every numbered item is done and tested.
Branch loop/phase4 only. Never switch, commit, push or merge. Usage limit is not a stop reason.

## Status
BUILT: 11 (owner check pending), 36, 39 (data only), 40, 41 (owner check pending), 42.
Moved out to body3d project (BODY3D_PLAN.md): 37, 38. Never touch src/components/body.
PARTIAL: none listed. Row 31 soak is still open.
Row 31 soak: rounds 1 to 211 done. Exit rule not met. Round 211 checkpoint green (tsc 0, 664 suites, 5,713 tests, 10 snapshots).

## Next
1. Round 213: checkpoint, tsc and full Jest, no file changes (in progress).
2. Round 212 unfinished: Goals save path code read and targeted tests.
3. Row 31 soak rounds on Food tab and Settings (feedback throttle).
4. Simulator check of Goals (kJ round trip, raised notice, macro split) after Isa or a round runs npx expo prebuild --clean.
5. Full Go race gate on a checkpoint round.
6. Row 39 item 2 only after Isa picks a weigh-in source.
7. Row 41: wire official Connect with Strava button once Isa adds the file.
8. Stop only when row 31 exit rule is met and no row is DIFFERENT or PARTIAL.

## Owner checks (OWNER_CHECKS_phase4.md, do not copy here)
- Device checks: row 23 list, row 40 snowflake, row 33 recapture, row 11 Health (HealthKit on app ID, prebuild clean, new dev build, grant and deny).
- SUBMISSION_READINESS.md section 6: ios/ is stale; fix is npx expo prebuild --clean.
- Gemini gemini-3.5-flash-lite live check; rotate LUME_TEST_GEMINI_API_KEY. Install Maestro; set E2E_EMAIL. Hosted migrations and web deploy to lume.fit.
- Row 41: Strava button zip into assets/brand/strava; WHOOP terms and logo; Apple artwork licence.
- Row 39: Isa chooses weigh-in source; confirm bodyProgressInputs mapping in src/lib/body/progress.ts.
- Goals: confirm Set my own is blocked until measurements exist; raised notice wording; stays until edit or reset; macros split on a raise; kJ held as fractional kcal.

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, non-ASCII digits, minus sign, unknown units, whole-gram chips. Owner: Clerk, SDK 57, npm audit, nested screens.
Streak for imports: should Strava or WHOOP imports count? Isa decides.
Official Connect with Strava button file: Isa must add it. Use the plain text label.

## Parked (post launch)
es and fr for figureLabel, figureLabelBack, settings.accountDetails.loadFailed, settings.appleHealthHint, Health purpose text, gymHistory.poweredByStrava, kJ range wording. Row 11 purpose strings are en only.
Subscription reads server record twice. Food tab pull to refresh blanks rows. Duplicated followToday and selectedFoodDate. Per 100 g maths repeated in detailRescale.ts and recipeIngredient.ts. Local SLOTS and round1 in label-scan.tsx. Prettier not a gate. Sex-matched figures. Muscle focus header dash while loading. Logging weight does not change profile weight (by design). Log weight refetch flashes skeleton. Blank ft/in has no black border. Body type cards could use BodyFigure decorative prop. Health body mass tested only against mock. Health provider does not persist requested status across relaunch. Profile edit while loading or failed allows empty name. Release builds show 'No plan yet' on Today's plan (owner decision). Switch moves only after iOS permission sheet closes. Any new Health screen must call getHealthProvider again on setting change. WHOOP sessions have no label. Gym history loads at most 200 sessions. Offline sessions from earlier days sit above newer server sessions until synced. Goals: target under 1,500 for a male profile; switch off while targets load or fail. Goals: blank protein floor can leave carbs at 0 for extreme weights (backend formula mirrored, left as is). Test act() warnings and about 209 'API unreachable' warnings from unmocked reads (harmless).

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Custom target raised only in custom mode. Raised custom target re-splits macros via deriveTargets; grams kept only when no measurements (Isa to confirm). kJ target kept unrounded in band (6,277 kJ round trips as 6,277). Deletion: Clerk first; 404 = deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account. Blank measurements never produce targets. Legal links open lume.fit. Custom with no measurements stores zero targets (logged). Set my own off while no recommendation. Same-day: latest entry is chart point. Manual entries win over Health samples. Health read off by default behind appleHealthEnabled. Weight sent in unit typed; failed save not queued offline. setAppleHealth(true) throws and leaves setting off on failure. iOS does not report read denials. Native bridge @kingstinct/react-native-healthkit 16.2.0. Steps read only; 5 hour limit resets 4:40am Adelaide. Settings cuisines use clay images. Row 42 Continue disabled until measurements valid. Strava logo in assets/brand/strava; no WHOOP file without Isa's terms. bodyProgressInputs mapping (Deurenberg, body type offsets, training volume 0 to 1 share) is my choice, needs confirming. New strings en only, listed in ENGLISH_ONLY. Jev advisory only. Round 213 is a read-only checkpoint; round 212 Goals read deferred.

## Gotchas
nvm use 22 (default shell Node 24). Jest --ci, TZ Australia/Adelaide. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. LUME_TEST_LIVE_AI unset. Render tests are *.render.test.tsx in src/__tests__/render/. src/lib/data/index.ts lists hooks.ts exports: add new hooks there. Prompts: one task, max 8 steps. Dev builds lack native HealthKit: prebuild and new build needed. ios/ stale: npx expo prebuild --clean before any local build. Every prompt must say: work only on loop/phase4, never switch, commit, push or merge.

## Loop log
Rounds 14 to 165: repeated usage limits, over-sized prompts. No stop.
Rounds 166 to 184: Row 11 built, Row 41 Apple Health card.
Rounds 187 to 201: Row 41 Strava, Row 11 permission fix, Goals kJ range, sex-change raise, kJ floor.
Rounds 205, 207, 209, 211: full checkpoints green.
Round 206: Goals raised-target notice. Round 208: macros follow sex-change raise.
Round 210: kJ round trip fixed and tested.
Round 212: Goals save path code read (not finished; prompt rejected by loop for missing branch rule).
Round 213: checkpoint prompt (tsc and full Jest, no file changes), rewritten after rejection.