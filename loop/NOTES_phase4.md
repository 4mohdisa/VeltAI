# Lume Loop Notes: Phase 4 (round 850)
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push or merge. Park owner steps in OWNER_CHECKS_phase4.md.

## State
BUILT 36 of 39. Owner check pending: 20, 26, 27. PARTIAL: 9, 23, 31.
Round 840 checkpoint GREEN: tsc 0; Jest 430 suites, 3,779 tests, 0 failed.
Next full Jest checkpoint: round 855. Until then: targeted tests only.
Clean bug hunt rounds: 0 of 10.

## Prompt limits
Brief allows up to 8 steps and 3 screens of one kind; keep to 5. Every prompt says: loop/phase4 only, no git. No simulator flow except row 23 and soak rows. Flag rule: one follow-up per flagged task.

## Blocked on Isa (do not retry)
- RELEASE: apply 20261201000002 to hosted Supabase before row 31 item 3 ships. Deploy backend (discard change) before app.
- URGENT: scan model shuts down 1 Dec 2026. One live scan by Isa. Rotate LUME_TEST_GEMINI_API_KEY; clear transcript.
- Design calls: scan removed then sign out; 403 vs 404 for another user's food; queue keys, idempotency, pool size, migrations, privacy wording.
- Item 10: keep resend (recommended). Feedback dedup needs migration and OK. Gap 2 app side: distinct Idempotency-Step-Key per exercise needs OK to edit src/lib/data/queue.ts. Gym exercise unique index needs OK (not used).
- Withdrawal rulings (OWNER_CHECKS_phase4.md 194, 195): withdraw then switch account; failed withdrawal undone on restart (item 18).
- Copy: consent, win back, leaving, target weight, paywall terms, retention, web legal and FAQ, Terms free tier, Summary gym error, withdrawal notice. One withdrawal key missing from es and fr.
- Apple, RevenueCat, tooling: Retention access, sandbox, product IDs, prices, push and HealthKit device steps, age rating, demo account, URLs, CI, E2E account, Maestro.
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT; drop of other account's write after sign in; onboarding answers cleared on sign in; AUTH_DISPATCH_DESIGN.md and eight DECISIONS.md lines; launch links may drop named screen.
- Accept Clerk __experimental_resourceCache for offline launch (PRIVACY_DATA.md line needed).
- Pins: expo 56.0.24, expo-router 56.2.22, @clerk/clerk-expo 2.20.4.
- Privacy: unsent food names stay in Keychain after sign out until that user returns.
- Owner checks: real iPhone Keychain launch; real Clerk sign in, revoked session, 30 min airplane mode return.

## Open work (row 31)
Done: 19 consent re-reads on focus. 14 ai-query keyed by queue session. Bug 12 closed. Bug 16 closed for reads (round 849: ai-query late answer guard).
NOW: round 850 food/history.tsx direct read with no session check (same class as bug 16).
Next: scan-calibration.tsx, integrations.tsx, RecipesList.tsx (same risk, one screen per round). Then bug 13, then goals.tsx typed-text leak check.
Open bugs: 1 offline launch (waits Clerk cache approval). 2 server 401 on accepted token never ends session. 3 link before gate may open unknown screen; Strava return. 4 analytics buffer overwritten after failed read. 5 failed Keychain delete ignored. 6 memory-only saves lost if Keychain unreadable. 7 onboarding restarts after failed read. 8 held edits lost on restart after conflict; double send may run learning twice. 9 late session restore tried once. 10 malformed 2xx duplicates: feedback (needs ruling); gym exercise steps (app side open); scan confirm with no session. 13 food tab misses consent changed elsewhere in same account. 18 failed withdrawal undone after restart (Blocked ruling).
Spotted: writes in src/lib/api.ts do not recheck account after token wait (not reproduced); A to B to A quick switch, B read may land in A stores (not reproduced); 403 covered ai-consent still shows Allow; next account covered consent keeps Allow; very fast cover misses consent given elsewhere; server failure says 'Couldn't reach the server' even on 500; feed and brain both failing show two identical error blocks; createExercise validates body before repeat key (should be 400); repeat answers 201, same as first insert; device-only failure says 'Check your connection'; ai-query 403 clears question with no retry; 402 shows wrong reason; two quick sends during cold consent read (not reproduced); stray \n in ai-query comment. Leaving: reason picked but not sent is lost at session end (by design, note for Isa). Keyed screens show old content until queue save finishes (needs queue.ts).

## Parked
Today energy card and training show no error. 18 act warnings. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. Sign out: workout after another sign in counts under that account. Plan and preferences show saved or failed after sign out. ARCHITECTURE.md out of date. Saved food and streak freezes bypass queue. Scan Save all opens rating before confirm. corrected_count includes discards. Midnight: Nutrition past-day meals; GET /api/gym/today sends no date. Retry-After unread; search with both sources down looks empty; Retention Apple webhook unsigned; getAnomalies hides failures; dismissAnomaly route missing; 49 id::text queries; 39 npm findings. Foreground signed out schedules default reminders. gymShapes.ts rename. Always-failing edit retries silently. Unknown feedback category blank title. Form throttle ends on unmount. Unset LUME_TEST_DATABASE_URL: TestPG skips silently. Settings reset resets units and language in memory. Account switch block repeated in six files (shared hook needs approval). PHASE4_ROWS.md lacks notes for rounds 774 to 839, 830 and 832. Brain card isError. Insights briefly says 'Lume is learning' during first load. Bug 14 hook note: useAIQuery can set unavailable after a late answer. Feedback text lost on session end even for same user (designed).

## Decisions (compressed)
Local Postgres and sandbox keys only. Deploys are Isa's. English only; es and fr untouched. Calorie floor 1500 (1200 female). Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only src/lib/billing/purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Rows 16-17 rollback is forward fix only. Unknown food figures show en dash, never 0. Writes kept on 5xx, 429, 408, timeout, lost connection or 401. Step key separate from Idempotency-Key. Flag rule: one follow-up per flagged task. Jev advisory only; never mentioned to Claude Code. No shared account-switch helper without Isa's approval. Round 850: food/history.tsx chosen over bug 13 (open cross-account leak first).

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin. jest --ci, never -u. LUME_TEST_DATABASE_URL on lume_test_local. Timezone mock: Adelaide. Render tests are *.render.test.tsx and mock LoadingSkeleton. Offline, Clerk getToken returns null. No git by Claude Code (read .git/HEAD). zsh does not split variables: use arrays. Held requests must be answered or Jest waits 15s. Wrap account changes in act. React Compiler drops deps a useCallback does not use.

## Next
Round 850: food/history.tsx session check. Round 851: scan-calibration.tsx. Round 852: integrations.tsx. Round 853: RecipesList.tsx. Then bug 13. Then goals.tsx typed-text leak check (one screen per round). Then one bug hunt round per method. Full checkpoint at round 855. Exit: 10 clean bug hunt rounds in a row, all gates green. Item 10 gap 2 waits for Isa's queue.ts OK.