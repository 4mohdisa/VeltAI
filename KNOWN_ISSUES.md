# Known issues (Phase 4)

Open and parked items, one per line. Items whose fix is in the code were removed on 30 Nov 2026. The section from the earlier loop is design and cleanup notes carried over and not rechecked.

## App
- Gym history list is not virtualised (src/app/gym/history.tsx). It needs a change to the ScrollView in Screen.tsx and to the shared Card. hydrationErrorScreens.test.ts pins the screen. Waits on Isa's Row 6 option.
- useHydration logs failures through devWarn (src/lib/data/hooks.ts). Dev builds only.
- Muscle and exercise names are English. They come from the server.
- Ask Lume: the 503 text arrives in the server's language (src/lib/data/aiBrain.ts).
- Ask Lume can show empty-answer copy behind the upgrade path, and handleUpgradeRequired does not read the paywall's result (src/lib/data/aiBrain.ts, src/lib/billing/upgradePrompt.ts).
- Food search shows 'No matches' for the 250 ms debounce (Food tab and new-recipe, src/lib/data/hooks.ts).
- Dev-only barcode buttons 'Simulate scan' and 'Unknown code' are English (src/app/food/barcode-scan.tsx). Dev builds only.
- aiQueryEmpty and aiQueryEmptyAnswer render tests overlap. Existing tests are not edited.
- PlannedValuesForm duplicates UNIT_OPTIONS.weight (src/components/gym/PlannedValuesForm.tsx). Left to keep each round's change small.
- scanCalibration.basedOn has no _one plural form (src/lib/i18n/locales, Row 16). Wording review pending.
- Preferences contentStyle uses a raw gap of 18, not a token. The design is final.
- Skeletons flash on repeat visits. Needs measuring first (Row 6).
- Food list has no getItemLayout. Measure first (Row 6).
- Analytics: feature_used accepts any short key; app_version or build could overwrite BUILD_TAGS (src/lib/analytics.ts). Editing this needs permission to change two pinned tests.
- Privacy and export: trial_started is never sent; the US cloud default is unconfirmed; the export is sent as text, not a .json file. Isa decides.
- Feedback: app_version carries the build number; there is no limit tighter than 120 per minute; the support mail link overlaps feedback. Isa decides.

## Backend
- 53 lines of backend SQL compare id::text, which bypasses the id index.
- getAnomalies and dismissAnomaly (src/lib/api.ts) call routes the backend does not have and degrade to empty, so the anomaly banner never appears.
- Recipe ingredients and saved meal items come back in random order, because they are sorted by a random UUID id (ORDER BY id in backend/internal/recipes/pg.go:126 and :292). Found in Round 173 and not fixed, since fixing it changes behaviour.
- Integration sync reads only the first page (Strava per_page=50 at backend/internal/integrations/strava.go:127, WHOOP limit=25 at whoop.go:108) and then moves last_sync_at to now (integrations.go:442), so any workouts past that page are never imported. Found in Round 174 and not fixed.
- **Fixed (30 Nov 2026) by supabase/migrations/20261201000002_scan_sessions_food_log_set_null.sql, not yet applied to the hosted database.** A food log that came from a photo scan cannot be deleted: scan_sessions.food_log_id references food_logs with no ON DELETE rule (supabase/migrations/20260712000001_onboarding_cuisine.sql:47), so DELETE FROM food_logs (backend/internal/food/pg.go) fails with a foreign key violation. Every pipeline scan links its session up front.

## Parked in the earlier loop (loop/NOTES.md)
- Row 103 item 1 and the Macros variant of item 2: need 7-day data, a food store data model change.
- Food: src/app/(tabs)/food.tsx:682-683; src/app/food/detail.tsx:315 and :683; day chip 66 vs 52/60; NumberEntryBar.tsx:108; multi-angle scan; anomaly banner. Parked as design deviations.
- Scan: three routes; black camera; guides; shutter 72; no gallery, My dishes or Quick add; busy states; radius 28. Parked as design deviations.
- Copy: 'por dia' vs 'al dia'; es and fr unreviewed; gym.tsx plurals hard coded; es.json Fibre labels duplicated. Wording review pending.
- Styles: button label colour; no danger token; literals 16 and 22 at src/app/profile/delete-account.tsx:116; hero title and BreakdownRow label numberOfLines 1; KickerTitle literals 10, 2, 1.1, -0.6; HERO_TITLE has no type token; button icon 18pt for a 16pt label; statLarge line height 100 at size 40. The design is final.
- Glass: back button fill three-way without system Liquid Glass; icon colour black vs #171717. The design is final.
- Layout: headerRight top 64 on Summary; Screen floating gap 12. The design is final.
- Goals: silent clamping; 'Saved as you type' is untrue (src/lib/i18n/locales/en.json:82, src/app/profile/goals.tsx:198). Isa decides the copy.
- Calendar: src/app/food/calendar.tsx:101, :110, :128; six-row scroll; Jump to today. Parked as design deviations.
- Gym: src/components/gym/MuscleChart.tsx:1; src/app/gym/muscles.tsx:75; src/app/gym/history.tsx:44-46; src/app/gym/session.tsx:116-123; dead chevrons; lb plan vs kg; cardio sets x 3.2; Summary streak pulses. Parked in the earlier loop.
- Charts: Energy scale 7-93%; gutter 48; literal fontSize 12; space.xs bar minimum; fractional bar heights; easing copied in two files; GrowBar animated height overrides base. The design is final.
- Cleanup: CHART_GUTTER_W and SCALE_LABEL_W copied in four screens; stale 'lifted VERBATIM' header; mixHex in src/components/domain/GymCalendar.tsx; duplicate SLOT_KEYS; row 103 item 10 stale refs. Left to keep changes small.
- Tests: sheetVariant.test.ts is brittle; no render tests for log-session, connected apps or Gym; 'API unreachable' warnings; no snapshot for This week's net view. Existing tests are not edited.
- Doc: stale headings and line refs (rows 102, 103, 110). Docs cleanup only.
- Backend: session calories; logged pill colour waits on a token. Isa decides.
- /tmp/lume-* leftovers. Removing them needs Isa's approval.
- Outside the 41 rows: secondary card headers (bundle :291); Steps per day sheet (bundle :655). Not in scope.

## Phase 4 Row 16
- The sync and connect handlers in backend/internal/integrations/integrations.go check the encryption key before the provider name, so an unknown provider without INTEGRATION_ENCRYPTION_KEY returns 503 instead of 404. Not fixed; needs Isa approval.

## Phase 4 Row 17 open items
- The migration schema test in backend/tests/migrations checks the table names used by backend SQL but not the column names.
- No test blocks a CREATE INDEX CONCURRENTLY migration, which would fail only inside the transaction deploy/migrate.sh wraps each migration in.

## Phase 4 Row 18b open items
- A NUL byte in a string input (path, query or JSON body) gets a 500 on 103 of the 169 fuzzed inputs, because Postgres refuses it in a text value; nothing is written. Parked: the fix is one shared 400 guard, see SECURITY_TEST_REPORT.md Part B.
- No outbound HTTP client sets CheckRedirect, so food search, Gemini, Claude, Clerk, Strava, WHOOP and Apple follow redirects to any host, and the USDA key (query string) and the Gemini and Claude key headers go with them. No user input picks the host. Parked: the fix is a shared redirect guard, see SECURITY_TEST_REPORT.md Part C.
- backend/tests/security/redirect_pg_test.go (TestPG_OutboundRedirectIsFollowedToAnotherHost) pins the open redirect finding for food search and the Gemini photo scan; the fix, a shared redirect guard, needs Isa's approval, and the test is flipped when it lands.

## Phase 4 Row 22 open items
- Logging a food with an unknown figure still saves 0, with no warning when Add is tapped while a dash shows (src/app/food/detail.tsx, src/app/(tabs)/food.tsx). Food logs cannot store an unknown figure. Parked.

## AI and scans (Row 20)
- Failed scans do not use the daily allowance, although the Gemini call may still be billed (backend/internal/scan).
- Scan cost per call is not measured (AI_COSTS.md).
- The daily cap can overshoot by a few calls when requests run in parallel (backend/internal/aiquota/aiquota.go).
- The live photo scan test got a 404 from the default scan model; the replacement waits on Isa (OWNER_CHECKS_phase4.md).
- HEIC and WebP photos skip the bitmap size check, and corrupt ones reach Gemini (backend/internal/scan/scan.go).

## Food search and food data (Row 21)
- The app does not read Retry-After, so the 429 message says 'in a minute' whatever the limit, and Retry works at once.
- The food search 429 message shows in release builds only; a dev build falls back to the local catalogue (src/lib/data/hooks.ts).
- Food search with both outside sources down looks like no results (Search in backend/internal/food/search.go).
- The Australian food table turns a missing protein, carb or fat figure into 0 (backend/internal/food/afcd.go).
- A saved food skips the value checks a food log gets, and a food name has no length limit (backend/internal/food).

## Gym, goals and subscriptions
- PATCH on a gym session accepts a future date and a negative duration (patchSession in backend/internal/gym/gym.go).
- already_checked_in does not say which date it is for, so it is not tied to the date the app shows (backend/internal/gym/schedule_pg.go).
- A workout's effort is kept on the device only and is not sent or queued (logGymSession in src/lib/data/mutations.ts).
- PUT /api/goals does not check weight_goal, activity_level or source (backend/internal/goals/goals.go).
- The RevenueCat webhook changes no access for paused, extended, non-renewing or temporary grant events (StateFor in backend/internal/entitlement/state.go).
- The Apple retention webhook does not verify Apple's signature (flag off), and the route table in backend/tests/authz_routes_test.go says it is signed by Apple.
- The app reaches Health only through a mock provider, which no screen uses (src/lib/health/index.ts). The inactive src/lib/health/appleHealth.ts also has a write call, while Health is meant to be read only.

## Other open items
- The seed command accepts any port on localhost, and the app cannot sign in as a seed user (backend/internal/localdb, backend/tools/seed/README.md).
- The web Privacy Policy does not mention push, Sentry or PostHog (web/lib/legal.ts).
- backend/Dockerfile uses the unpinned tag golang:1.26-bookworm.
- Two hooks named useApi do similar work (src/lib/data/energy.ts, src/lib/data/gymSchedule.ts).
- Older docs still use the pre-rename variable prefix, for example FIRST_RUN_CHECKLIST.md and DEPLOYMENT_SECURITY.md.

## Parked, carried over from the loop notes, not rechecked
- Gym: a refresh does not replay the queue; yesterday's refused workout may stay in the streak; a lost reply shows a workout twice; screens do not redraw at midnight; leaving a session can stack the tabs.
- Feedback: an error and a retry count twice; the rating form can send twice; the Ask me switch, don't ask again and npm run feedback are not built.
- Paywall: win back copy; a cancelled plan opens win back; a refunded plan shows the paywall; Restore during a purchase and Subscribe during a restore.
- Backend: the gym sessions query misleads the planner; the profile insert repeats on food create; some errors are swallowed; an expired integration token answers 502; rate limits have no security test.
- AI: null or {} from Gemini is accepted; the Claude fallback model is a legacy one.
- Tests and tooling: act warnings in the summaryGymStatus test; the secrets scanner misses some keys; npm audit has findings left.

## Open items from Row 25 (offline queue)
- A pipeline scan started on a past day sends today's date with no meal (scan.pipeline and scan.pipelineMulti in src/lib/api.ts).
- Label scan leaves fibre out of the row it shows before the next refresh, and puts ml in that row's grams field; the values sent to the server include both fibre and the ml unit (src/app/food/label-scan.tsx).
- A food edit held after a conflict is lost on restart (src/lib/data/mutations.ts).
- The delete of a synced food that gets no answer, or a 408, 429, 5xx or unreadable 2xx, is queued and hidden until it lands; where the photo scan migration above is not applied, the server answers every delete of a photo scan food with a 5xx, online too, so it stays queued and hidden while the server still counts it.
- Gym sessions and recipes have no version check.
- A save already on the wire when the food is deleted still lands (src/lib/offline/queue.ts).
- A write still on the wire at sign-out that fails after another account has signed in is dropped, because that sign-in removes the first account's unsent writes (DECISIONS.md, round 705). Pinned by queueOnWire.render.test.tsx.
- ARCHITECTURE.md is out of date: it says a first try on the wire at sign-out is never queued, and that edits to a food already on the server are not queued. Both are.
- Two test titles are out of date: "sign-out empties" in expiredSessionFirstSave.test.ts and quickAddMeal401Queue.test.ts hold only for writes with no account id.
- **Fixed (1 Dec 2026, round 728).** An edit that was saved but whose answer was lost, followed by another edit of the same food before the replay, met a 409 against itself, and a restart then lost both edits (sendHeldEdits in src/lib/data/mutations.ts). Test: "an edit saved with its answer lost, then another edit" in foodOfflineEdit.test.ts. A first try answered by an unreadable 2xx or a 5xx is queued too since round 744.
- **Fixed (1 Dec 2026, round 748).** A food edit replayed while its food was being opened could meet a conflict with itself on the next edit: when the replay went out before the food was on screen, or was found already saved while its sheet was open. A refresh read before the replay could also put the old value back, and the next save from the sheet then undid the edit (sendHeldEdits in src/lib/data/mutations.ts, hydrateFoodLog in src/lib/data/hooks.ts). Test: "a food opened around its replay" in foodOfflineEdit.test.ts.
- **Fixed (1 Dec 2026, round 711).** An edit queued with an add or scan confirm was lost when the replay landed and its PATCH then met a 429 or 5xx (sendHeldEdits in src/lib/data/mutations.ts).
- **Fixed (1 Dec 2026, round 712).** hydrateFoodLog had no session check, so a read answered after a sign-out could show the old account's food to the next one (src/lib/data/hooks.ts).
