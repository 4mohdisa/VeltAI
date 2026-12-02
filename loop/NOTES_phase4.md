# Lume Loop Notes: Phase 4 (round 905)
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push, merge or switch branches. Owner steps go to OWNER_CHECKS_phase4.md.

## NEXT
Round 905: checkpoint. Run tsc, full Jest, Go race (-count=1). List and fix the remaining act() warnings in test files only. Clears the 904 flag (no checks were run).
Round 906: hunt, servings sheet dragged past the close point during a send (no simulator).
Then the ParameterForm comma fix (needs a failing test first).

## State
BUILT 36 of 39. Owner check pending: 20, 26, 27. PARTIAL: 9, 23, 31.
Gates at 903: tsc 0; Jest 441 suites, 4,083 tests; Go race 49 ok. 6 act() warnings remain.
Clean hunt rounds: 0 of 10. Streak reset at 881, 884, 886, 887, 889, 892, 893, 895 to 899.

## Limits
Up to 8 steps per prompt. Up to 3 screens of one kind. One follow-up per flagged task, then park. Never two closing-check rounds in a row. No git in prompts. Branch rule in every prompt. No simulator until row 23 and soak. Go checkpoints use -count=1.

## Blocked on Isa (do not retry)
- Release: apply 20261201000002 to hosted Supabase before row 31 item 3. Backend deploys before app.
- Urgent: scan model shuts 1 Dec 2026. Isa runs one live scan, rotates LUME_TEST_GEMINI_API_KEY, clears transcript.
- Fibre: empty fibre saves 0 g until food log fibre is nullable (schema migration). Isa ruling needed.
- Rulings: scan removed then sign out; 403 vs 404 for others' food; queue keys, idempotency, pool size, migrations; resend (keep); feedback dedup; queue.ts gap 2; gym exercise unique index; withdrawal (OWNER_CHECKS 194, 195); recipe and list step keys; shared number parser; shared account switch hook.
- Account switch scope: should screens (Strava/WHOOP, others) close on an account switch app-wide?
- Product: custom targets, goal mode, macro split, units persistence; typed 0 macros save as 0; template exercise PATCH (backend schedule.go patchTemplateExercise) cannot clear planned sets, reps, weight, weight unit, duration or rest. Latent: no client sends it. Fix the same way as template duration if exercise editing in templates ships.
- Copy: consent, win back, leaving, paywall terms, retention, legal and FAQ, Summary gym error, withdrawal notice.
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT; onboarding answers cleared on sign in; launch links may drop named screen; pins expo 56.0.24, expo-router 56.2.22, @clerk/clerk-expo 2.20.4; unsent food names in Keychain after sign out.
- Apple, RevenueCat, tooling: Retention access, sandbox, product IDs, push and HealthKit device steps, age rating, demo account, URLs, CI, E2E account, Maestro.
- Owner checks: iPhone Keychain launch; real Clerk sign in, revoked session, 30 min airplane return.

## Row 31
Done: 19, 14, bugs 12, 13, 16, 18, 20; hunt rounds 850 to 873, 876, 878, 879, 881 to 898, 904; template duration clear (899); 901 scan fibre (partial, see Blocked); 902 follow-up: no changes; 903 act() test fix (test only); 904 hunt: no bug a user can hit (latent PATCH above).
Exit: 10 clean hunt rounds, all gates green.

Open bugs: 1 offline launch (waits Clerk cache). 2 server 401 on accepted token never ends session. 3 link before gate may open unknown screen. 4 analytics buffer overwritten after failed read. 5 failed Keychain delete ignored. 6 memory-only saves lost if Keychain unreadable. 7 onboarding restarts after failed read. 8 held edits lost after conflict. 9 late session restore tried once. 10 malformed 2xx duplicates (feedback, gym exercise steps, scan confirm). 19 failed withdrawal undone after restart. 20 custom targets, goal mode, units memory only.

Ask Lume: 402 shows 'no answer' after paywall and loses the question; 403 clears it (parked, needs new state).
Typed-number leftovers (parked until parser approved): ParameterForm drops comma values; kg to lb drops comma; 1,234 read as 1.234; NumberEntryBar drops minus, cuts over 6 characters, reads lone point as 0; macros typed 0 save as 0 (Isa question).

## Spotted, not fixed
Toast after leaving My Meals or SavedMealsList (minor, SavedMealsList fixed). 403 on covered ai-consent shows Allow. createExercise validates before repeat key. On-screen content stays until the queue stores a switch (needs queue.ts). Fast A to B to A may keep B's data (not reproduced). Goals plan save after account switch may show wrong account. Servings sheet can be dragged past the close point during a send and stays there (hunt 906). NumberEntryBar Done label is hard-coded English (fine, English only). Simulator check of NumberEntryBar refusal and scrim guard still needed in row 23.

## Parked
Today energy card no error; GET /api/food/logs timeout in full runs; 342 console.error, 115 console.warn; ARCHITECTURE.md out of date; saved food and streak freezes bypass queue; 49 id::text queries; 39 npm findings; always-failing edit retries silently; form throttle ends on unmount; unset LUME_TEST_DATABASE_URL skips TestPG silently; account switch block repeated in six files (shared hook needs Isa OK); src/app/food/meals.tsx:26 literal in comment; Strava/WHOOP page stays open on account switch; empty fibre stored as 0 g (Blocked).

## Decisions (compressed)
Local Postgres and sandbox keys only. Deploys are Isa's. English only; es and fr untouched. Calorie floor 1500 (1200 female). Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only src/lib/billing/purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Unknown food figures show en dash, never 0. Writes kept on 5xx, 429, 408, timeout, lost connection or 401. Keyed sessions: key={session} via useSyncExternalStore plus storeInSession. Double send guard: sending ref before the send, cleared in finally. Account switch saves return true only for the starting account. Shared number parser and shared hooks need Isa's OK, so fixes stay local. Round 899: template duration fix needed a backend change in schedule.go; kept. Round 901 flag closed at 902 with no changes. Round 903: act fix in two test files, no source changes. Round 904: hunt, no changes, flagged for no checks run; 905 is the checkpoint that clears it. Jev advisory only, never mentioned to Claude Code.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin. jest --ci, never -u. LUME_TEST_DATABASE_URL on lume_test_local. Timezone mock: Adelaide. Render tests are *.render.test.tsx and mock LoadingSkeleton. Held requests must be answered or Jest waits 15s. Wrap account changes in act. Tests never go under src/app. zsh does not split variables: use arrays. Branch check: read .git/HEAD, never run git.