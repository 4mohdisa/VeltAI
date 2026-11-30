# Lume Loop Notes: Phase 4 (round 864)
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push or merge. Park owner steps in OWNER_CHECKS_phase4.md.

## State
BUILT 36 of 39. Owner check pending: 20, 26, 27. PARTIAL: 9, 23, 31.
862 full checkpoint green (tsc 0; Jest 438 suites, 4,025 tests; go race 49 ok). Next full run: 870.
Clean bug hunt rounds: 0 of 10. Reset ruling after 844 is Isa's.

## Limits
Prompts: max 8 numbered steps, up to 3 screens or components of one kind. One follow-up per flagged task, then park. Never two closing-check rounds in a row. No git, no simulator (row 23 and soak only).

## Blocked on Isa (do not retry)
- Release: apply 20261201000002 to hosted Supabase before row 31 item 3. Backend deploys before app.
- Urgent: scan model shuts down 1 Dec 2026. Isa runs one live scan, rotates LUME_TEST_GEMINI_API_KEY, clears transcript.
- Rulings: scan removed then sign out; 403 vs 404 for others' food; queue keys, idempotency, pool size, migrations, privacy wording; item 10 resend (keep); feedback dedup (migration); queue.ts OK for gap 2; gym exercise unique index; withdrawal (OWNER_CHECKS 194, 195); recipe log step key; SavedMealsList and RecipesList step key.
- Copy: consent, win back, leaving, target weight, paywall terms, retention, web legal and FAQ, Terms free tier, Summary gym error, withdrawal notice; one withdrawal key missing in es and fr.
- Apple, RevenueCat, tooling: Retention access, sandbox, product IDs, prices, push and HealthKit device steps, age rating, demo account, URLs, CI, E2E account, Maestro.
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT; other account's write dropped after sign in; onboarding answers cleared on sign in; AUTH_DISPATCH_DESIGN.md and eight DECISIONS.md lines; launch links may drop named screen.
- Accept Clerk __experimental_resourceCache offline (PRIVACY_DATA.md line needed). Pins: expo 56.0.24, expo-router 56.2.22, @clerk/clerk-expo 2.20.4.
- Privacy: unsent food names stay in Keychain after sign out until that user returns.
- Owner checks: iPhone Keychain launch; real Clerk sign in, revoked session, 30 min airplane return.

## Row 31
Done: 19, 14, bugs 12 and 16 (reads), 850, 851, 852, 854, 858 (bug 13), 859, 860, 862 checkpoint green, 863 SavedMealsList account switch (tsc 0, lint clean, render test 23 pass; existing saved meals tests were not run).
Next: 864 follow-up runs the existing saved meals and recipe tests (tsc, Jest on matched files). Then custom goals persistence check (memory only?). Then bug hunt, one method per round. Full checkpoint at 870.
Open bugs: 1 offline launch (waits Clerk cache). 2 server 401 on accepted token never ends session. 3 link before gate may open unknown screen; Strava return. 4 analytics buffer overwritten after failed read. 5 failed Keychain delete ignored. 6 memory-only saves lost if Keychain unreadable. 7 onboarding restarts after failed read. 8 held edits lost after conflict; double send may run learning twice. 9 late session restore tried once. 10 malformed 2xx duplicates: feedback (ruling), gym exercise steps (app side open), scan confirm with no session. 18 failed withdrawal undone after restart (ruling).
Spotted, not fixed: Food tab first yes sends second setConsent. insights.tsx asks on focus only. api.ts no account check after token wait; A to B to A switch. 403 on covered ai-consent shows Allow. 500 says Couldn't reach the server. Feed and brain show two identical error blocks. createExercise validates before repeat key; repeat answers 201. Device-only failure says Check your connection. ai-query 403 clears question; 402 wrong reason; possible double send. api.recipes.log has no step key. RecipesList: refresh failure silent; toast survives account switch after logging. SavedMeals: leaving mid-log resets spinners. Strava or WHOOP page stays open on switch. Keyed screens show old content until queue save ends (queue.ts). Rows read before midnight keep Today/Yesterday labels. Goals: plan save after switch shows saved or failed for wrong account. Custom targets and goal mode may be memory only (check).

## Parked
Today energy card and training show no error. 18 act warnings. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. Sign out: other account's workout counts; plan and preferences show saved or failed. ARCHITECTURE.md out of date. Saved food and streak freezes bypass queue. Scan Save all opens rating before confirm. corrected_count includes discards. Midnight: Nutrition past-day meals; GET /api/gym/today sends no date. Retry-After unread; search with both sources down looks empty; Retention Apple webhook unsigned; getAnomalies hides failures; dismissAnomaly route missing; 49 id::text queries; 39 npm findings. Foreground signed-out schedules default reminders. gymShapes.ts rename. Always-failing edit retries silently. Unknown feedback category blank title. Form throttle ends on unmount. Unset LUME_TEST_DATABASE_URL: TestPG skips silently. Settings reset clears units and language in memory. Account switch block repeated in six files (shared hook needs Isa's OK). PHASE4_ROWS.md missing notes for some rounds. Brain card isError. Insights says Lume is learning on first load. useAIQuery late answer. Feedback text lost on session end (designed). Failed insight dismissal silent. Consent silent when behind. Fast A to B to A may keep B data (not reproduced). Shared SavedMealsList and RecipesList toast code (no helper approved).

## Decisions (compressed)
Local Postgres and sandbox keys only. Deploys are Isa's. English only; es and fr untouched. Calorie floor 1500 (1200 female). Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only src/lib/billing/purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Rows 16-17 rollback is forward fix only. Unknown food figures show en dash, never 0. Writes kept on 5xx, 429, 408, timeout, lost connection or 401. Step key separate from Idempotency-Key. Jev advisory only, never mentioned to Claude Code. No shared account-switch helper without Isa's approval. Keyed sessions: key={session} via useSyncExternalStore plus storeInSession. Consent banner keyed on queueSession directly.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin. jest --ci, never -u. LUME_TEST_DATABASE_URL on lume_test_local. Timezone mock: Adelaide. Render tests are *.render.test.tsx and mock LoadingSkeleton. Offline, Clerk getToken returns null. zsh does not split variables: use arrays. Held requests must be answered or Jest waits 15s. Wrap account changes in act. React Compiler drops deps a useCallback does not use. Screen tests go under src/__tests__, never src/app. Consent module mocks need ...jest.requireActual.

## Next
864 follow-up: run existing saved meals and recipe tests. Then custom goals persistence check. Then bug hunt, one method per round. Full checkpoint at 870. Exit: 10 clean hunt rounds in a row, all gates green.