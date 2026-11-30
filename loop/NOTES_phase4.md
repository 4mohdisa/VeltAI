# Lume Loop Notes: Phase 4 (round 832)
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push or merge. Park owner steps in OWNER_CHECKS_phase4.md.

## State
BUILT 36 of 39. Owner check pending: 20, 26, 27. PARTIAL: 9, 23, 31.
Last full checkpoint: round 826 (tsc 0, Jest 429 suites, 3,757 tests, 18 act warnings). Full checkpoint due after the Insights and gym batch.
Clean bug hunt rounds: 0 of 10.
Round 829 Brain card ErrorState done; round 830 follow-up closed (six files 118 of 118, tsc 0). Round 831 report: no change needed; full Jest not run.
Loop rejected a 8-step prompt (max 5, one component). Round 832 prompt is 5 steps, one screen.

## Blocked on Isa (do not retry)
- RELEASE: apply 20261201000002 to hosted Supabase before row 31 item 3 ships. Deploy backend (discard change) before app.
- URGENT: scan model shuts down 1 Dec 2026. One live scan by Isa. Rotate LUME_TEST_GEMINI_API_KEY; clear transcript.
- Design calls: scan removed then sign out; 403 vs 404 for another user's food; queue keys, idempotency, pool size, migrations, privacy wording.
- Item 10 ruling: keep resend (recommended). Feedback dedup needs migration and OK.
- Withdrawal rulings (OWNER_CHECKS_phase4.md 194, 195): withdraw then switch account; failed withdrawal undone on restart (item 18).
- Copy: consent, win back, leaving, target weight, paywall terms, retention, web legal and FAQ, Terms free tier, Summary gym error, withdrawal notice.
- Apple, RevenueCat, tooling: Retention access, sandbox, product IDs, prices, push and HealthKit device steps, age rating, demo account, URLs, CI, E2E account, Maestro.
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT; drop of other account's write after sign in; onboarding answers cleared on sign in; AUTH_DISPATCH_DESIGN.md and eight DECISIONS.md lines; launch links may drop named screen.
- Accept Clerk __experimental_resourceCache for offline launch (PRIVACY_DATA.md line needed).
- Pins: expo 56.0.24, expo-router 56.2.22, @clerk/clerk-expo 2.20.4.
- Privacy: unsent food names stay in Keychain after sign out until that user returns.
- Owner checks: real iPhone Keychain launch; real Clerk sign in, revoked session, 30 min airplane mode return.

## Open work (row 31)
1 offline launch (waits Clerk cache approval). 2 server 401 on accepted token never ends session. 3 link before gate may open unknown screen; Strava return. 4 analytics buffer overwritten after failed read. 5 failed Keychain delete ignored; notification settings may leak. 6 memory-only saves lost if Keychain unreadable. 7 onboarding restarts after failed read. 8 held edits lost on restart after conflict; double send may run learning twice. 9 late session restore tried once. 10 malformed 2xx duplicates: (1) feedback sends, needs Blocked ruling; (2) gym exercise steps insert with no dedup; (3) scan confirm with no session inserts without key. 12 feedback and leaving keep A's text after direct switch. 13 food tab misses consent changed elsewhere in same account. 14 useAIQuery 'unavailable' stays after switch. 15 signing out changes session before Clerk ends it. 16 sub-ms read after direct switch can get A's data. 18 failed withdrawal undone after restart (Blocked ruling).
Spotted: consent screen stays in stack with Allow ready after save succeeds behind another screen. privacy.tsx may toast success for a dropped withdrawal. If feed and brain both fail, two identical error blocks show, each with Retry.
Round 832 in progress: Insights shares one brain read with the Brain card (insights.tsx).

## Parked
Today energy card and training show no error. 18 act warnings. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. Sign out: workout after another sign in counts under that account. Plan and preferences show saved or failed after sign out. ARCHITECTURE.md out of date. Saved food and streak freezes bypass queue. Scan Save all opens rating before confirm. corrected_count includes discards. Midnight: Nutrition past-day meals; GET /api/gym/today sends no date. Retry-After unread; search with both sources down looks empty; Retention Apple webhook unsigned; getAnomalies hides failures; dismissAnomaly route missing; 49 id::text queries; 39 npm findings. Foreground signed out schedules default reminders. gymShapes.ts rename. Always-failing edit retries silently. Unknown feedback category blank title. Form throttle ends on unmount. Unset LUME_TEST_DATABASE_URL: TestPG skips silently. Settings reset resets units and language in memory. Account switch block repeated in six files (shared hook needs approval). PHASE4_ROWS.md lacks notes for rounds 774 to 832. Direct switch: B's early data cleared; feedback and leaving inputs stay. Food misses consent changed elsewhere in same account. Worker exit warning; aiBrain.reads.test.ts (round 798) likely cause, not proven. Brain card isError.

## Decisions (compressed)
Local Postgres and sandbox keys only. Deploys are Isa's. English only; es and fr untouched. Onboarding target optional; calorie floor 1500 (1200 female). Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only src/lib/billing/purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Rows 16-17 rollback is forward fix only. Unknown food figures show en dash, never 0. Writes kept on 5xx, 429, 408, timeout, lost connection or 401. Flag rule: one follow-up per flagged task; never two closing-check rounds in a row. Jev advisory only; never mentioned to Claude Code. No shared account-switch helper without Isa's approval. Prompts: max 5 numbered steps, one screen or component (loop rule over brief's 8 steps). Prompts name the loop/phase4 branch rule and forbid git commands.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin. jest --ci, never -u. LUME_TEST_DATABASE_URL on lume_test_local. Timezone mock: Adelaide. Render tests are *.render.test.tsx. Offline, Clerk getToken returns null. No git by Claude Code. Held requests must be answered or Jest waits 15s. Wrap account changes in act. React Compiler drops deps a useCallback does not use. __resetForTests clears queue listeners, including session.ts.

## Protected
src/lib/mock/data.ts, src/__tests__/helpers/useApiHarness.ts, ios/, listSessions defaults in src/lib/api.ts, backend/tests/scan/learning_store_pg_test.go, foodDays.test.ts (branches only), loop files, .claude/settings.json, storekit/, src/lib/offline/queue.ts (no change without approval). Existing migrations never edited. src/app/_layout.tsx needs Isa's approval.

## Next
Round 832: Insights shared brain read (insights.tsx). Round 833: gym exercise step dedup (item 10 gap 2). Then privacy.tsx withdrawal toast. Then full Jest checkpoint. Then bug hunt rounds, one method per round. Exit: 10 clean bug hunt rounds in a row, all gates green.