# Lume Loop Notes: Phase 4 (round 840)
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push or merge. Park owner steps in OWNER_CHECKS_phase4.md.

## State
BUILT 36 of 39. Owner check pending: 20, 26, 27. PARTIAL: 9, 23, 31.
Last full Jest checkpoint: round 833 (tsc 0; 430 suites, 3,771 tests; 18 act warnings). Rounds 834 to 839 have no full run.
Round 839: consent screen saved-behind-another-screen fix (aiConsentScreen.render.test.tsx 34 of 34). Type check ran twice; full Jest not run.
Clean bug hunt rounds: 0 of 10.

## Blocked on Isa (do not retry)
- RELEASE: apply 20261201000002 to hosted Supabase before row 31 item 3 ships. Deploy backend (discard change) before app.
- URGENT: scan model shuts down 1 Dec 2026. One live scan by Isa. Rotate LUME_TEST_GEMINI_API_KEY; clear transcript.
- Design calls: scan removed then sign out; 403 vs 404 for another user's food; queue keys, idempotency, pool size, migrations, privacy wording.
- Item 10 ruling: keep resend (recommended). Feedback dedup needs migration and OK. Not yet in OWNER_CHECKS_phase4.md; add it.
- Item 10 gap 2 app side: distinct Idempotency-Step-Key per exercise. Needs OK to edit src/lib/data/queue.ts.
- Gym exercise step unique index needs OK (not used; derived id used instead).
- Withdrawal rulings (OWNER_CHECKS_phase4.md 194, 195): withdraw then switch account; failed withdrawal undone on restart (item 18).
- Copy: consent, win back, leaving, target weight, paywall terms, retention, web legal and FAQ, Terms free tier, Summary gym error, withdrawal notice. Withdrawal 'Try again' has no direct retry (needs new line). One withdrawal key missing from es and fr.
- Apple, RevenueCat, tooling: Retention access, sandbox, product IDs, prices, push and HealthKit device steps, age rating, demo account, URLs, CI, E2E account, Maestro.
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT; drop of other account's write after sign in; onboarding answers cleared on sign in; AUTH_DISPATCH_DESIGN.md and eight DECISIONS.md lines; launch links may drop named screen.
- Accept Clerk __experimental_resourceCache for offline launch (PRIVACY_DATA.md line needed).
- Pins: expo 56.0.24, expo-router 56.2.22, @clerk/clerk-expo 2.20.4.
- Privacy: unsent food names stay in Keychain after sign out until that user returns.
- Owner checks: real iPhone Keychain launch; real Clerk sign in, revoked session, 30 min airplane mode return.

## Open work (row 31)
1 offline launch (waits Clerk cache approval). 2 server 401 on accepted token never ends session. 3 link before gate may open unknown screen; Strava return. 4 analytics buffer overwritten after failed read. 5 failed Keychain delete ignored; notification settings may leak. 6 memory-only saves lost if Keychain unreadable. 7 onboarding restarts after failed read. 8 held edits lost on restart after conflict; double send may run learning twice. 9 late session restore tried once. 10 malformed 2xx duplicates: (1) feedback sends, needs Blocked ruling; (2) gym exercise steps, backend done, app side open; (3) scan confirm with no session inserts without key. 12 feedback and leaving keep A's text after direct switch. 13 food tab misses consent changed elsewhere in same account. 14 useAIQuery 'unavailable' stays after switch. 15 signing out changes session before Clerk ends it. 16 sub-ms read after direct switch can get A's data. 18 failed withdrawal undone after restart (Blocked ruling). 19 consent screen covered when consent is given on a second consent screen still shows Allow or old error on return; fix: ask again on return.
Spotted: server failure text says 'Couldn't reach the server' even on a 500; feed and brain both failing show two identical error blocks; createExercise validates body before repeat key (should be 400 on invalid repeat); repeat answers 201, same as first insert; device-only failure notice says 'Check your connection' (copy, Isa); device-only failure behind another screen shows no message while server failure shows a toast (existing test expects this).

## Parked
Today energy card and training show no error. 18 act warnings. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. Sign out: workout after another sign in counts under that account. Plan and preferences show saved or failed after sign out. ARCHITECTURE.md out of date. Saved food and streak freezes bypass queue. Scan Save all opens rating before confirm. corrected_count includes discards. Midnight: Nutrition past-day meals; GET /api/gym/today sends no date. Retry-After unread; search with both sources down looks empty; Retention Apple webhook unsigned; getAnomalies hides failures; dismissAnomaly route missing; 49 id::text queries; 39 npm findings. Foreground signed out schedules default reminders. gymShapes.ts rename. Always-failing edit retries silently. Unknown feedback category blank title. Form throttle ends on unmount. Unset LUME_TEST_DATABASE_URL: TestPG skips silently. Settings reset resets units and language in memory. Account switch block repeated in six files (shared hook needs approval). PHASE4_ROWS.md lacks notes for rounds 774 to 838 (and 839). Direct switch: B's early data cleared; feedback and leaving inputs stay. Food misses consent changed elsewhere in same account. Brain card isError. Insights briefly says 'Lume is learning' during first load.

## Decisions (compressed)
Local Postgres and sandbox keys only. Deploys are Isa's. English only; es and fr untouched. Onboarding target optional; calorie floor 1500 (1200 female). Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only src/lib/billing/purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Rows 16-17 rollback is forward fix only. Unknown food figures show en dash, never 0. Writes kept on 5xx, 429, 408, timeout, lost connection or 401. Step key is separate from Idempotency-Key (shared across steps). Flag rule: one follow-up per flagged task; never two closing-check rounds in a row. Jev advisory only; never mentioned to Claude Code. No shared account-switch helper without Isa's approval. Prompts: max 8 numbered steps, up to 3 screens or components of one kind; name the loop/phase4 branch rule and forbid git commands.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin. jest --ci, never -u. LUME_TEST_DATABASE_URL on lume_test_local. Timezone mock: Adelaide. Render tests are *.render.test.tsx. Offline, Clerk getToken returns null. No git by Claude Code (read .git/HEAD). zsh does not split variables: use arrays. Held requests must be answered or Jest waits 15s. Wrap account changes in act. React Compiler drops deps a useCallback does not use. __resetForTests clears queue listeners, including session.ts. Render tests must mock LoadingSkeleton.

## Next
Round 840: full tsc and full Jest checkpoint (read only, this round). Round 841: if green, one bug hunt round (method: read a screen's code for bugs). If red, one follow-up fix for the failing suite only. Then bug hunt rounds, one method per round. Exit: 10 clean bug hunt rounds in a row, all gates green. Item 10 gap 2 waits for Isa's queue.ts OK. Item 19 is the next fix once the checkpoint is clean.