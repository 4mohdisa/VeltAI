# Lume Loop Notes: Phase 4 (round 819)
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push or merge. Park owner steps in OWNER_CHECKS_phase4.md.

## State
BUILT 36 of 39. Owner check pending: 20, 26, 27. PARTIAL: 9, 23, 31.
Last full checkpoint (817): tsc 0, Jest 429 suites, 3,750 tests, 10 snapshots pass, 18 act warnings, no worker exit warning. Timeout line for GET /api/food/logs is simulated (fake timers).
Clean bug hunt rounds: 0 of 10.

## Blocked on Isa (do not retry)
- RELEASE BLOCKER: apply 20261201000002 to hosted Supabase before row 31 item 3 ships.
- URGENT: scan model shuts down 1 Dec 2026. One live scan by Isa.
- Rotate LUME_TEST_GEMINI_API_KEY (printed earlier); clear transcript.
- Deploy backend (discard change) before app.
- Design calls: scan removed then sign out; 403 vs 404 for another user's live food; queue keys, idempotency, pool size, migrations, privacy wording.
- Copy: consent, win back, leaving, target weight, paywall terms, retention, web legal and FAQ, Terms free tier, Summary gym error, withdrawal notice.
- Apple, RevenueCat, tooling: Retention access, sandbox, product IDs, prices, push and HealthKit device steps, age rating, demo account, URLs, CI, E2E account, Maestro.
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT; drop of another account's write after sign in; onboarding answers cleared on sign in; AUTH_DISPATCH_DESIGN.md and eight DECISIONS.md lines; launch links may drop named screen.
- Accept Clerk __experimental_resourceCache for offline launch (PRIVACY_DATA.md line needed).
- Pins: expo 56.0.24, expo-router 56.2.22, @clerk/clerk-expo 2.20.4.
- Privacy: unsent food names stay in Keychain after sign out until that user returns.
- Owner checks: real iPhone Keychain launch; real Clerk sign in, revoked session, 30 min airplane mode return.
- Rulings (OWNER_CHECKS lines 194, 195): withdraw then switch account; failed withdrawal undone on restart.

## Open work (row 31, in order)
1. Offline launch: waits for Clerk cache approval.
2. Server 401 on a token Clerk accepts never ends session; sign in after offline launch may loop.
3. Link before gate may open unknown screen; Strava return has no screen while running.
4. Analytics buffer overwritten after failed read.
5. Failed Keychain delete at sign out ignored; notification settings may reach next account.
6. Memory-only saves lost if Keychain unreadable until app closes.
7. Onboarding restarts at Welcome after failed read.
8. Held edits lost on restart after real conflict; double send may run learning twice.
9. Late session restore tried once; no network keeps app signed out until relaunch.
10. Malformed 2xx reply to saved send invites duplicate.
11. Direct switch skips rest of resetAllStores (analytics, notification settings, reminders, feature use, scan pollers).
12. Feedback and leaving screens keep A's text after direct switch.
13. AI consent: withdrawal copy (Blocked). Food tab misses consent changed elsewhere in same account.
14. useAIQuery 'unavailable' stays after switch.
15. Signing out changes session before Clerk ends it; mounted card may read as leaving user once.
16. Sub-ms read after direct switch can get A's data.
17. acceptAiConsent returns true if account switches during a device write that succeeds; consent screen navigates for next account.
18. Withdrawal whose device write failed comes undone after restart (ruling, Blocked).

IN PROGRESS: round 819, privacy.tsx success toast for a dropped withdrawal (step: no toast when the account changed; render test).

## Parked
Brain card ignores isError; Today energy card and training show no error. 18 act warnings. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. Sign out: workout after another sign in counts under that account. Plan and preferences show saved or failed after sign out. ARCHITECTURE.md out of date. Saved food and streak freezes bypass queue. Scan Save all opens rating before confirm. corrected_count includes discards. Midnight: Nutrition past-day meals; GET /api/gym/today sends no date. Retry-After unread; search with both sources down looks empty; Retention Apple webhook unsigned; getAnomalies hides failures; dismissAnomaly route missing; 49 id::text queries; 39 npm findings. Foreground signed out schedules default reminders. gymShapes.ts rename. Always-failing edit retries silently. Unknown feedback category blank title. Form throttle ends on unmount. Unset LUME_TEST_DATABASE_URL: TestPG skips silently. Settings reset resets units and language in memory. Account switch block repeated in six files (shared hook needs approval). PHASE4_ROWS.md lacks notes for rounds 774 to 815 and most rounds since 801. Withdrawal notice says 'Couldn't reach the server' even when only the device write failed (copy Blocked). Direct switch: B's data arriving before the queue reports is cleared; feedback and leaving inputs stay (item 12).

## Decisions (compressed)
Local Postgres and sandbox keys only. Deploys are Isa's. English only; es and fr untouched. Onboarding target optional; calorie floor 1500 (1200 female). Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account (owner, choice, time, version). acceptAiConsent true only when stored. Only src/lib/billing/purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Rows 16-17 rollback is forward fix only. Unknown food figures show en dash, never 0. Writes kept on 5xx, 429, 408, timeout, lost connection or 401. Flag rule: one follow-up per flagged task; never two closing-check rounds in a row. Jev signals advisory only; never mentioned to Claude Code. No shared account-switch helper without Isa's approval. Round 819: loop rejected the prompt for 7 steps (max 5); rewritten to 5 steps.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin. jest --ci, never -u. LUME_TEST_DATABASE_URL on lume_test_local. Timezone mock: Adelaide. Render tests are *.render.test.tsx. Offline, Clerk getToken returns null. No git by Claude Code. Held requests must be answered or Jest waits 15s. Wrap account changes in act. React Compiler drops deps a useCallback does not use. __resetForTests clears queue listeners, including session.ts.

## Protected
src/lib/mock/data.ts, src/__tests__/helpers/useApiHarness.ts, ios/, listSessions defaults in src/lib/api.ts, backend/tests/scan/learning_store_pg_test.go, foodDays.test.ts (branches only), loop files, .claude/settings.json, storekit/. Existing migrations never edited. src/app/_layout.tsx needs Isa's approval.

## Next
Round 819: privacy.tsx toast fix and its render test. Then item 17 (acceptAiConsent false after account change), then item 10 (malformed 2xx), Brain card isError, then bug hunt rounds, one method per round. Exit: 10 clean bug hunt rounds in a row, all gates green. Full Jest checkpoint at the next checkpoint round.