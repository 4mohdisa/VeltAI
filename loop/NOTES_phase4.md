# Lume Loop Notes: Phase 4 (round 912)
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push, merge or switch branches. Owner steps go to OWNER_CHECKS_phase4.md.

## NEXT
Round 912 retry (running): onboarding kg/lb switch keeps a comma decimal (2,5 becomes 2.5). Local helper only, render test, no shared parser. The 8 step prompt was rejected by the loop; this retry uses 5 steps.
Then: label-scan numeric fields hunt (comma, minus, length, empty as 0).
Then: Go race checkpoint (-count=1), not the round right after a closing check.

## State
BUILT 36 of 39. Owner check pending: 20, 26, 27. PARTIAL: 9, 23, 31.
Last full gates at 910: tsc 0; Jest 444 suites, 4,111 tests. Round 911: act() fixed in featureUse.test.ts (both kinds, 0 warnings, tsc 0).
Go race 49 ok at 907.
Clean hunt rounds: 0 of 10. Streak reset at 881, 884, 886, 887, 889, 892, 893, 895 to 899, 906.

## Limits
Loop accepts max 5 numbered steps per prompt (Isa's 8 is not yet enforced by the loop). Up to 3 screens of one kind. One follow-up per flagged task, then park. Never two closing-check rounds in a row. No git in prompts. Branch rule in every prompt. No simulator until row 23 and soak. Go checkpoints use -count=1.

## Blocked on Isa (do not retry)
- Release: apply 20261201000002 to hosted Supabase before row 31 item 3. Backend deploys before app.
- Urgent: scan model shuts 1 Dec 2026. Isa runs one live scan, rotates LUME_TEST_GEMINI_API_KEY, clears transcript.
- Fibre: empty fibre saves 0 g until food log fibre is nullable (schema migration).
- Rulings: scan removed then sign out; 403 vs 404 for others' food; queue keys, idempotency, pool size, migrations; resend (keep); feedback dedup; queue.ts gap 2; gym exercise unique index; withdrawal; recipe and list step keys; shared number parser; shared account switch hook; should screens close on account switch app-wide.
- Product: custom targets, goal mode, macro split, units persistence; typed 0 macros save as 0; template exercise PATCH cannot clear optional fields (latent).
- Copy: consent, win back, leaving, paywall terms, retention, legal and FAQ, Summary gym error, withdrawal notice.
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT; onboarding answers cleared on sign in; launch links may drop named screen; pins expo 56.0.24, expo-router 56.2.22, @clerk/clerk-expo 2.20.4; unsent food names in Keychain after sign out.
- Apple, RevenueCat, tooling: Retention access, sandbox, product IDs, push and HealthKit device steps, age rating, demo account, URLs, CI, E2E account, Maestro.
- Owner checks: iPhone Keychain launch; real Clerk sign in, revoked session, 30 min airplane return.

## Row 31
Done: 19, 14, bugs 12, 13, 16, 18, 20; hunt rounds 850 to 873, 876, 878, 879, 881 to 898, 904; template duration clear (899); 901 scan fibre (partial); 902 no changes; 903 and 905 act() fixes; 904 no user-reachable bug; 906 servings sheet drag during a send; 907 checkpoint clean; 908 ParameterForm comma decimal; 909 prompt rejected (too many steps); 910 checkpoint; 911 featureUse.test.ts act() fixed; 912 rejected for 8 steps, retried at 5.
Exit: 10 clean hunt rounds, all gates green.

Open bugs: 1 offline launch (waits Clerk cache). 2 server 401 on accepted token never ends session. 3 link before gate may open unknown screen. 4 analytics buffer overwritten after failed read. 5 failed Keychain delete ignored. 6 memory-only saves lost if Keychain unreadable. 7 onboarding restarts after failed read. 8 held edits lost after conflict. 9 late session restore tried once. 10 malformed 2xx duplicates (feedback, gym exercise steps, scan confirm). 19 failed withdrawal undone after restart. 20 custom targets, goal mode, units memory only.

Ask Lume: 402 shows 'no answer' after paywall and loses the question; 403 clears it (parked, needs new state).
Typed-number leftovers: 1,234 read as 1.234 (parser parked until approved); kg to lb drops comma (onboarding switch, round 912 retry); NumberEntryBar drops minus, cuts over 6 characters, reads lone point as 0; macros typed 0 save as 0 (Isa question).

## Spotted, not fixed
Toast after leaving My Meals or SavedMealsList (minor). 403 on covered ai-consent shows Allow. createExercise validates before repeat key. On-screen content stays until the queue stores a switch (needs queue.ts). Fast A to B to A may keep B's data (not reproduced). Goals plan save after account switch may show wrong account. NumberEntryBar Done label is hard-coded English (fine, English only). Drag feel of servings sheet needs a device check in row 23. Simulator check of NumberEntryBar refusal and scrim guard still needed in row 23.

## Parked
Today energy card no error; GET /api/food/logs timeout in full runs; 342 console.error, 115 console.warn; ARCHITECTURE.md out of date; saved food and streak freezes bypass queue; 49 id::text queries; 39 npm findings; always-failing edit retries silently; form throttle ends on unmount; unset LUME_TEST_DATABASE_URL skips TestPG silently; account switch block repeated in six files (shared hook needs Isa OK); Strava/WHOOP page stays open on account switch; empty fibre stored as 0 g (Blocked); template-exercise PATCH cannot clear optional fields (latent); react-test-renderer deprecation notice (286 lines of noise, Isa to schedule).

## Decisions (compressed)
Local Postgres and sandbox keys only. Deploys are Isa's. English only; es and fr untouched. Calorie floor 1500 (1200 female). Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only src/lib/billing/purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Unknown food figures show en dash, never 0. Writes kept on 5xx, 429, 408, timeout, lost connection or 401. Keyed sessions: key={session} via useSyncExternalStore plus storeInSession. Double send guard: sending ref before the send, cleared in finally. Account switch saves return true only for the starting account. Shared number parser and shared hooks need Isa's OK, so fixes stay local. Drag during a send is refused and springs back; never closes mid-send. Jev advisory only, never mentioned to Claude Code. Round 912: Jev's onboarding pick chosen over label-scan. Round 912 prompt rejected by loop for 8 steps; rewritten to 5 steps.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin. jest --ci, never -u. LUME_TEST_DATABASE_URL on lume_test_local. Timezone mock: Adelaide. Render tests are *.render.test.tsx and mock LoadingSkeleton. Held requests must be answered or Jest waits 15s. Wrap account changes in act. Reanimated mock re-creates shared values each render: record withTiming via jest.mock of 'react-native-reanimated/mock'. Fire gestures with react-native-gesture-handler/jest-utils (fling velocity over 800). Tests never go under src/app. zsh does not split variables: use arrays or xargs. Branch check: read .git/HEAD, never run git. Loop rejects prompts with more than 5 numbered steps.