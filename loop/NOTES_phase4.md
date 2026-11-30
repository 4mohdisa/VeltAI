# Lume Loop Notes: Phase 4 (round 859)
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push or merge. Park owner steps in OWNER_CHECKS_phase4.md.

## State
BUILT 36 of 39. Owner check pending: 20, 26, 27. PARTIAL: 9, 23, 31.
Checkpoint 857 GREEN (tsc 0; Jest 435 suites, 3,951 tests; go test ./... 49 ok).
Clean bug hunt rounds: 0 of 10 (reset ruling after 844 is Isa's).

## Prompt limits
One screen or component per prompt. Up to 5 numbered steps. loop/phase4 only, no git, no simulator (row 23 and soak only). One follow-up per flagged task. Never two closing-check rounds in a row.

## Blocked on Isa (do not retry)
- RELEASE: apply 20261201000002 to hosted Supabase before row 31 item 3 ships. Deploy backend before app.
- URGENT: scan model shuts down 1 Dec 2026. One live scan by Isa. Rotate LUME_TEST_GEMINI_API_KEY; clear transcript.
- Rulings: scan removed then sign out; 403 vs 404 for another user's food; queue keys, idempotency, pool size, migrations, privacy wording; item 10 resend (keep); feedback dedup (needs migration); gap 2 app side needs OK to edit src/lib/data/queue.ts; gym exercise unique index; withdrawal rulings (OWNER_CHECKS 194, 195); recipe log step key.
- Copy: consent, win back, leaving, target weight, paywall terms, retention, web legal and FAQ, Terms free tier, Summary gym error, withdrawal notice; one withdrawal key missing in es and fr.
- Apple, RevenueCat, tooling: Retention access, sandbox, product IDs, prices, push and HealthKit device steps, age rating, demo account, URLs, CI, E2E account, Maestro.
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT; drop of other account's write after sign in; onboarding answers cleared on sign in; AUTH_DISPATCH_DESIGN.md and eight DECISIONS.md lines; launch links may drop named screen.
- Accept Clerk __experimental_resourceCache for offline launch (PRIVACY_DATA.md line needed).
- Pins: expo 56.0.24, expo-router 56.2.22, @clerk/clerk-expo 2.20.4.
- Privacy: unsent food names stay in Keychain after sign out until that user returns.
- Owner checks: real iPhone Keychain launch; real Clerk sign in, revoked session, 30 min airplane mode return.

## Open work (row 31)
Done: 19, 14, bugs 12 and 16 (reads), 850 food/history.tsx, 851 integrations.tsx, 852 scan-calibration.tsx, 854 RecipesList.tsx, 858 bug 13 (Food tab consent banner follows consent changes in the same account; 7 render tests).
Next: 859 RecipesList stale toast after switch (one component). Then 860 goals.tsx typed-text check. Full checkpoint (tsc, full Jest, Go) at 862.
Open bugs: 1 offline launch (waits Clerk cache). 2 server 401 on accepted token never ends session. 3 link before gate may open unknown screen; Strava return. 4 analytics buffer overwritten after failed read. 5 failed Keychain delete ignored. 6 memory-only saves lost if Keychain unreadable. 7 onboarding restarts after failed read. 8 held edits lost after conflict; double send may run learning twice. 9 late session restore tried once. 10 malformed 2xx duplicates: feedback (ruling); gym exercise steps (app side open); scan confirm with no session. 18 failed withdrawal undone after restart (ruling).
Spotted: Food tab first yes sends a second setConsent (hasAiConsent re-asserts); insights.tsx asks on focus only; calories card comment misplaced above InsightsBanner in food.tsx; api.ts writes do not recheck account after token wait; A to B to A switch; 403 covered ai-consent shows Allow; server 500 says 'Couldn't reach the server'; feed and brain failures show two identical error blocks; createExercise validates body before repeat key; repeat answers 201; device-only failure says 'Check your connection'; ai-query 403 clears question with no retry; 402 wrong reason; api.recipes.log no step key (possible double log); RecipesList silent refresh failure; RecipesList stale toast naming A's recipe after switch (859). Strava or WHOOP page open during switch stays open. Keyed screens show old content until queue save finishes (needs queue.ts). Rows read before midnight keep Today/Yesterday labels until refresh.

## Parked
Today energy card and training show no error. 18 act warnings. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. Sign out: workout after another sign in counts under that account. Plan and preferences show saved or failed after sign out. ARCHITECTURE.md out of date. Saved food and streak freezes bypass queue. Scan Save all opens rating before confirm. corrected_count includes discards. Midnight: Nutrition past-day meals; GET /api/gym/today sends no date. Retry-After unread; search with both sources down looks empty; Retention Apple webhook unsigned; getAnomalies hides failures; dismissAnomaly route missing; 49 id::text queries; 39 npm findings. Foreground signed out schedules default reminders. gymShapes.ts rename. Always-failing edit retries silently. Unknown feedback category blank title. Form throttle ends on unmount. Unset LUME_TEST_DATABASE_URL: TestPG skips silently. Settings reset resets units and language in memory. Account switch block repeated in six files (shared hook needs Isa's approval). PHASE4_ROWS.md lacks notes for rounds 774 to 839, 843 to 848, 851 to 857. Brain card isError. Insights briefly says 'Lume is learning' on first load. Bug 14 hook note: useAIQuery can set unavailable after a late answer. Feedback text lost on session end (designed). Failed insight dismissal is silent. Ask Lume: 402 shows 'no answer'; 403 clears the question; possible double send. Consent: silent when behind. OAuth page stays open after a switch. api.ts: no account check after the token wait (not reproduced). Fast A to B to A may keep B's data (not reproduced). createExercise validates before repeat check. Clean hunt rounds need Isa's reset ruling after 844.

## Decisions (compressed)
Local Postgres and sandbox keys only. Deploys are Isa's. English only; es and fr untouched. Calorie floor 1500 (1200 female). Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only src/lib/billing/purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Rows 16-17 rollback is forward fix only. Unknown food figures show en dash, never 0. Writes kept on 5xx, 429, 408, timeout, lost connection or 401. Step key separate from Idempotency-Key. Flag rule: one follow-up per flagged task. Jev advisory only; never mentioned to Claude Code. No shared account-switch helper without Isa's approval. Sessions keyed like history.tsx and integrations.tsx: key={session} via useSyncExternalStore plus storeInSession. Consent banner keyed on queueSession directly (phase14Regression pins 'void hasAiConsent().then').

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin. jest --ci, never -u. LUME_TEST_DATABASE_URL on lume_test_local. Timezone mock: Adelaide. Render tests are *.render.test.tsx and mock LoadingSkeleton. Offline, Clerk getToken returns null. No git by Claude Code (read .git/HEAD). zsh does not split variables: use arrays. Held requests must be answered or Jest waits 15s. Wrap account changes in act. React Compiler drops deps a useCallback does not use. Test files for src/app screens go under src/__tests__, never src/app. Mocks of the consent module need ...jest.requireActual.

## Next
Round 859: RecipesList stale toast (one component). Round 860: goals.tsx typed-text check. Full checkpoint (tsc, full Jest, Go) at 862. Then one bug hunt round per method. Exit: 10 clean bug hunt rounds in a row, all gates green. Item 10 gap 2 waits for Isa's queue.ts OK.