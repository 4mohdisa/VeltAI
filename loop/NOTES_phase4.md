# Lume Loop Notes: Phase 4 (round 893)
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push, merge or switch branches. Owner steps go to OWNER_CHECKS_phase4.md.

## NEXT
Round 893 (this round): apply the goals save fix to saveFoodPreferences (src/lib/data/mutations.ts, src/app/profile/preferences.tsx) if it has the same flaw. Then one hunt method per round, rotating (property tests, diff review, verify rerun, code read). Clean rounds count toward 10.

LOOP NOTE: the loop caps a prompt at 5 numbered steps. Keep every prompt at 5 or fewer. Prompts name files fully after a handover. Every prompt names the branch and forbids branch changes.

## State
BUILT 36 of 39. Owner check pending: 20, 26, 27. PARTIAL: 9, 23, 31.
Gates at 890: tsc 0; Jest 441 suites, 4,083 tests; Go race 49 ok.
Clean hunt rounds: 0 of 10. Streak reset at 881, 884, 886, 887, 889, 892.

## Limits
Max 5 numbered steps per prompt. Max 3 screens of one kind. One follow-up per flagged task, then park. Never two closing-check rounds in a row. No git in prompts. No simulator until row 23 and soak. Go checkpoints use -count=1.

## Blocked on Isa (do not retry)
- Release: apply 20261201000002 to hosted Supabase before row 31 item 3. Backend deploys before app.
- Urgent: scan model shuts 1 Dec 2026. Isa runs one live scan, rotates LUME_TEST_GEMINI_API_KEY, clears transcript.
- Rulings: scan removed then sign out; 403 vs 404 for others' food; queue keys, idempotency, pool size, migrations; resend (keep); feedback dedup; queue.ts gap 2; gym exercise unique index; withdrawal (OWNER_CHECKS 194, 195); recipe and list step keys; shared number parser; shared account switch hook.
- Product: custom targets, goal mode, macro split, units persistence (device recommended); typed 0 macros save as 0 (minimum?).
- Copy: consent, win back, leaving, paywall terms, retention, legal and FAQ, Summary gym error, withdrawal notice; one withdrawal key missing in es and fr.
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT; onboarding answers cleared on sign in; launch links may drop named screen; pins expo 56.0.24, expo-router 56.2.22, @clerk/clerk-expo 2.20.4; unsent food names in Keychain after sign out.
- Apple, RevenueCat, tooling: Retention access, sandbox, product IDs, push and HealthKit device steps, age rating, demo account, URLs, CI, E2E account, Maestro.
- Owner checks: iPhone Keychain launch; real Clerk sign in, revoked session, 30 min airplane return.

## Row 31
Done: 19, 14, bugs 12, 13, 16, 18, 20, token account check (889); rounds 850 to 873, 876, 878, 879 decimal comma, 881 hunt, 882 Ask Lume double send, 883 Food tab double consent, 884 consent self-heal, 885 checkpoint, 886 RecipesList double send, 887 SavedMealsList double send, 888 My Meals hunt, 889 api.ts account check, 890 checkpoint, 891 goals code read, 892 goals plan save fix (savePlan returns true only for the starting account; toast only on true).
Exit: 10 clean hunt rounds, all gates green.

Open bugs: 1 offline launch (waits Clerk cache). 2 server 401 on accepted token never ends session. 3 link before gate may open unknown screen. 4 analytics buffer overwritten after failed read. 5 failed Keychain delete ignored. 6 memory-only saves lost if Keychain unreadable. 7 onboarding restarts after failed read. 8 held edits lost after conflict. 9 late session restore tried once. 10 malformed 2xx duplicates (feedback, gym exercise steps, scan confirm). 19 failed withdrawal undone after restart. 20 custom targets, goal mode, units memory only.

Ask Lume: 402 shows 'no answer' after paywall and loses the question; 403 clears it (parked, needs new state).
Typed-number leftovers (parked until parser approved): gym parameter 1,5 dropped; label scan fibre emptied saves 0; pasted negative saved; kg to lb drops comma; template duration keeps old value; 1,234 read as 1.234.

## Spotted, not fixed
SaveFoodPreferences after switch (893 target, checked this round). Sheet closes mid-log when scrim tapped; toast after leaving My Meals or SavedMealsList (minor). Strava or WHOOP page stays open on switch. 403 on covered ai-consent shows Allow. createExercise validates before repeat key. 18 act warnings. On-screen content stays until the queue stores a switch (needs queue.ts). Fast A to B to A may keep B's data in stores (not reproduced). The 401 retry path waits for a token too, looks safe, not re-checked.

## Parked
Today energy card no error; GET /api/food/logs timeout in full runs; 342 console.error, 115 console.warn; ARCHITECTURE.md out of date; saved food and streak freezes bypass queue; 49 id::text queries; 39 npm findings; always-failing edit retries silently; form throttle ends on unmount; unset LUME_TEST_DATABASE_URL skips TestPG silently; account switch block repeated in six files (shared hook needs Isa OK); literal '\n  //' comment at src/app/food/meals.tsx:26.

## Decisions (compressed)
Local Postgres and sandbox keys only. Deploys are Isa's. English only; es and fr untouched. Calorie floor 1500 (1200 female). Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only src/lib/billing/purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Unknown food figures show en dash, never 0. Writes kept on 5xx, 429, 408, timeout, lost connection or 401. Keyed sessions: key={session} via useSyncExternalStore plus storeInSession. Self-heal consent marked done once the server accepts a yes. Double send guard: sending ref before the send, cleared in finally (882, 886, 887). api.ts account check after token wait: plain error, kept only by runOrQueue for its own account (889). Account switch saves return true only for the starting account (892). Shared number parser and shared hooks need Isa's OK, so fixes stay local. Prompts capped at 5 steps (loop rule). Jev advisory only, never mentioned to Claude Code.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin. jest --ci, never -u. LUME_TEST_DATABASE_URL on lume_test_local. Timezone mock: Adelaide. Render tests are *.render.test.tsx and mock LoadingSkeleton. Held requests must be answered or Jest waits 15s. Wrap account changes in act. Tests never go under src/app. zsh does not split variables: use arrays.