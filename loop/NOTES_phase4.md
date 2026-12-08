# Lume Loop Notes: Phase 4 (reopened 8 Dec 2026)

NOT FINISHED. Never stop while any row is DIFFERENT or PARTIAL. BUILT only when every numbered item is done and tested.
Branch loop/phase4 only. Never switch, commit, push or merge. Usage limit is not a stop reason.
One task per prompt. Max 5 numbered steps per prompt. Every prompt must say to work only on loop/phase4.

## Status
BUILT: 11 (owner check pending), 36, 37, 38, 39 (data only), 40, 41 (owner check pending), 42.
PARTIAL: none.
Row 31 soak: rounds 1 to 14 done. Exit rule (10 clean rounds in a row) not met.

## Next
1. Round 194: follow-up for round 193. Run tsc and localeParity, remove stale Row 11 'Row 39 note' line in OWNER_CHECKS_phase4.md, fix appleHealth.ts header comment (in progress).
2. Merge the Apple Health steps into the Row 11 section of OWNER_CHECKS_phase4.md and drop overlapping Entitlement and Deny items.
3. Row 31 soak rounds on screens with no round yet.
4. Full Go race gate on a checkpoint round.
5. Row 39 item 2 only after Isa picks a weigh-in source.
6. Row 41 follow-up (post launch): WHOOP Powered by Strava style label, after WHOOP terms and logos.
7. Stop only when row 31 exit rule is met and no row is DIFFERENT or PARTIAL.

## Owner checks (OWNER_CHECKS_phase4.md, do not copy here)
- Device checks: row 23 list, row 40 snowflake, row 33 recapture, row 11 Health (turn on HealthKit on app ID, prebuild clean, new dev build, grant and deny on device). Deny expected result: switch turns on with no data (iOS never reports a denied read).
- SUBMISSION_READINESS.md section 6: ios/ is stale; fix is npx expo prebuild --clean (no rm -rf).
- es and fr for figureLabel, figureLabelBack, settings.accountDetails.loadFailed, settings.appleHealthHint, Health purpose text (post launch).
- NSHealthShareUsageDescription en text review. ENGLISH_ONLY.
- Gemini gemini-3.5-flash-lite live check; rotate LUME_TEST_GEMINI_API_KEY. Install Maestro; set E2E_EMAIL. Hosted migrations and web deploy to lume.fit.
- Row 41: official Connect with Strava button zip into assets/brand/strava; WHOOP terms and logo files; Apple artwork licence (Apple Health icon, once HealthKit is on app ID).
- Row 39: Isa chooses weigh-in source. Confirm bodyProgressInputs mapping in src/lib/body/progress.ts.
- Product decisions listed in OWNER_CHECKS_phase4.md.

## Blocked on Isa (do not retry)
Idempotency-Key, hosted unit migrations, log bounds, non-ASCII digits, minus sign, unknown units, whole-gram chips. Owner: Clerk, SDK 57, npm audit, nested screens.

## Parked (post launch)
Subscription reads server record twice. Food tab pull to refresh blanks rows. Duplicated followToday and selectedFoodDate. Per 100 g maths repeated in detailRescale.ts and recipeIngredient.ts. Local SLOTS and round1 in label-scan.tsx. Test act() warnings in other files. Prettier not a gate. Sex-matched figures. Muscle focus header dash while loading. Logging weight does not change profile weight (by design). Log weight refetch flashes skeleton. Blank ft/in has no black border. Body type cards could use BodyFigure decorative prop. Health body mass tested only against mock. Health provider does not persist requested status across relaunch. Streak test label numbering. Profile edit while loading or failed allows empty name. Release builds show 'No plan yet' on Today's plan (owner decision). Soak record lags repo. Switch moves only after iOS permission sheet closes; second tap not blocked during sheet. Any new Health screen must call getHealthProvider again on setting change. Health purpose text in es and fr (ENGLISH_ONLY). WHOOP sessions have no strava style flag or label (database uses whoop_workout_id). gymHistory.poweredByStrava has no es or fr.

## Decisions
Calorie floor 1500 (1200 female). Calorie target raised, never lowered, on sex change. Deletion: Clerk first; 404 = deleted. Only purchases.ts imports RevenueCat. No health or body values in analytics. Analytics and notifications off by default. AI consent per account. Blank measurements never produce targets. Legal links open lume.fit. Muscle heat map uses volume share, decorative for screen readers. Custom with no measurements stores zero targets (logged). Jev advisory only. Usage limit is not a stop reason. New strings en only, listed in ENGLISH_ONLY. Same-day: latest entry is chart point. Manual entries win over Health samples on same day. Health read off by default behind appleHealthEnabled. Weight sent in unit typed; failed save not queued offline. Row 41: no WHOOP file without Isa's terms. Strava logo kept in assets/brand/strava. Strava official button not drawn as a substitute: plain text label if file missing. Powered by Strava label driven by strava flag from ListSessions, English only. bodyProgressInputs mapping (Deurenberg estimate, body type offsets, training volume 0 to 1 share) is my choice, needs confirming. Steps read only; 5 hour limit resets 4:40am Adelaide. Rows 37 and 38 moved to 3D project (BODY3D_PLAN.md, branch body3d): do not touch src/components/body, assets/body3d or body figure code. Row 39 is data only, no drawing. Settings cuisines use clay images. Row 42 Continue disabled until measurements are valid. HealthKit interface is read only, five read types. Native read errors return empty data. getHealthProvider selects real provider only when appleHealthEnabled and module available. Settings switch asks permission before turning on; off calls resetRequested. setAppleHealth(true) throws and leaves the setting off when HealthKit returns false or throws (round 191). iOS does not report read denials, so a denial shows as connected with no data. Native bridge is @kingstinct/react-native-healthkit 16.2.0. Health purpose text and new strings stay English only (Isa's 25 Nov override).

## Gotchas
nvm use 22 (default shell is Node 24). Jest --ci, TZ Australia/Adelaide. LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable for Go and verify. LUME_TEST_LIVE_AI unset. Render tests are *.render.test.tsx in src/__tests__/render/ (never under src/app/). src/lib/data/index.ts lists hooks.ts exports by name: add new hooks there. Keep prompts to one task, one component, max 5 steps. Existing dev builds lack the native HealthKit module: prebuild and new build needed.

## Loop log
Rounds 14 to 165: repeated 5 hour usage limits, a missing branch rule (round 80), over-sized prompts (rounds 128, 132). No stop.
Rounds 166 to 184: Row 11 built, Row 41 Apple Health card.
Round 185: Row 41 item (c) prompt rejected for being more than one component.
Round 186: checkpoint passed. tsc 0 errors, Jest 664 of 664 suites and 5693 of 5693 tests.
Rounds 187 to 190: Row 41 Strava button, backend strava field, Powered by Strava label; Row 41 closed BUILT with owner checks.
Round 191: Row 11 permission failure fix done (setting stays off on failed or denied request).
Round 192: act() warning fixed in settingsAppleHealth stored-setting test.
Round 193: docs fixes for OWNER_CHECKS and SUBMISSION_READINESS (Apple Health steps split out). Flagged by automatic check (tests not run). Jev ranked ask 62%, run 27%; ran instead (ask not allowed).
Round 194: follow-up for round 193 (tsc and localeParity run, stale lines fixed).