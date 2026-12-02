# Lume Loop Notes: Phase 4 (round 880)
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push, merge or switch branches. Owner steps go to OWNER_CHECKS_phase4.md.

## NEXT
Round 880: hunt round, method property tests on typed-number input (NumberEntryBar sanitise). Test only unless a one-line bug is found. Then hunt rounds 881 onward, one method per round, counting clean rounds toward 10.

## State
BUILT 36 of 39. Owner check pending: 20, 26, 27. PARTIAL: 9, 23, 31.
Last full gates: checkpoint 878 green (tsc 0; Jest 439 suites, 4,064 tests; act warnings 18; Go race 49 ok, 11 no test files, -count=1).
Clean bug hunt rounds: 0 of 10. Round 879 found a bug, so it does not count. Reset ruling after 844 is Isa's.

## Limits
Max 5 numbered steps per prompt. Up to 3 screens of one kind. One follow-up per flagged task, then park. Never two closing-check rounds in a row. No git in prompts. No simulator (row 23 and soak only). Go checkpoints use -count=1. Every prompt starts with the loop/phase4 branch rule.

## Blocked on Isa (do not retry)
- Release: apply 20261201000002 to hosted Supabase before row 31 item 3. Backend deploys before app.
- Urgent: scan model shuts down 1 Dec 2026. Isa runs one live scan, rotates LUME_TEST_GEMINI_API_KEY, clears transcript.
- Rulings: scan removed then sign out; 403 vs 404 for others' food; queue keys, idempotency, pool size, migrations, privacy wording; item 10 resend (keep); feedback dedup migration; queue.ts gap 2; gym exercise unique index; withdrawal (OWNER_CHECKS 194, 195); recipe and list step keys; shared number parser (comma and empty field).
- Custom targets, goal mode, macro split, units persistence: server or device (OWNER_CHECKS_phase4.md). Recommendation: device storage for units.
- Copy: consent, win back, leaving, target weight, paywall terms, retention, web legal and FAQ, Terms free tier, Summary gym error, withdrawal notice; one withdrawal key missing in es and fr.
- Apple, RevenueCat, tooling: Retention access, sandbox, product IDs, prices, push and HealthKit device steps, age rating, demo account, URLs, CI, E2E account, Maestro.
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT; other account's write dropped after sign in; onboarding answers cleared on sign in; AUTH_DISPATCH_DESIGN.md and eight DECISIONS.md lines; launch links may drop named screen; Clerk offline cache (PRIVACY_DATA.md line needed); pins expo 56.0.24, expo-router 56.2.22, @clerk/clerk-expo 2.20.4; unsent food names stay in Keychain after sign out.
- Macros and fibre saved as 0 when typed on purpose: set a minimum? (product call).
- Owner checks: iPhone Keychain launch; real Clerk sign in, revoked session, 30 min airplane return.

## Row 31
Done: 19, 14, bugs 12, 13, 16, rounds 850 to 873, 876 goals typed text fix, 872 RecipesList follow-up closed, 878 checkpoint green, 879 decimal comma fix (NumberEntryBar one line; custom food, label scan, measurements one line each; one test assertion each).
Exit: 10 clean hunt rounds, all gates green.

Open bugs: 1 offline launch (waits Clerk cache). 2 server 401 on accepted token never ends session. 3 link before gate may open unknown screen; Strava return. 4 analytics buffer overwritten after failed read. 5 failed Keychain delete ignored. 6 memory-only saves lost if Keychain unreadable. 7 onboarding restarts after failed read. 8 held edits lost after conflict; double send may run learning twice. 9 late session restore tried once. 10 malformed 2xx duplicates: feedback (ruling), gym exercise steps, scan confirm with no session. 18 failed withdrawal undone after restart (ruling). 19 custom targets, goal mode, units memory only (Isa choice).

Typed-number sweep (879), closed as partly done, leftovers parked until Isa approves the shared parser:
- Gym parameter form: 1,5 dropped silently.
- Label scan: emptied fibre saves 0 g, not unknown; pasted negative saved.
- Onboarding weight: kg to lb drops comma decimal; 70abc accepted as 70.
- Custom food: comma in calories shows the positive-number error.
- New template: clearing duration when editing keeps old value.
- Thousands separator 1,234 reads as 1.234 (goals, decimal bar, custom food, label scan).
- Zero macros and fibre typed on purpose save as 0 (Isa's call).
- Comma fix now copied in goals, custom food, label scan, measurements.

Spotted, not fixed: Food tab second setConsent on first yes. insights asks on focus only. api.ts no account check after token wait. 403 on covered ai-consent shows Allow. 500 says Couldn't reach the server. createExercise validates before repeat key. ai-query: 403 clears question, 402 wrong reason, possible double send. RecipesList: late answer after leaving shows toast on next screen (kept on purpose). Switching to My Meals closes recipes list early. SavedMeals: leaving mid-log resets spinners; second log possible. Strava or WHOOP page stays open on switch. Rows read before midnight keep Today or Yesterday labels. Goals: plan save after switch shows wrong account. Unused languageOverride and setLanguage in settings store.

## Parked
Today energy card no error; 18 act warnings (AppStateProvider in featureFeedbackHost and clerkBridgePushToken render tests); GET /api/food/logs timeout in full runs; 342 console.error, 115 console.warn; ARCHITECTURE.md out of date; saved food and streak freezes bypass queue; Scan Save all opens rating before confirm; corrected_count includes discards; midnight Nutrition past-day meals; GET /api/gym/today no date; Retry-After unread; search with both sources down looks empty; Retention Apple webhook unsigned; getAnomalies hides failures; dismissAnomaly route missing; 49 id::text queries; 39 npm findings; signed-out schedules default reminders; gymShapes.ts rename; always-failing edit retries silently; unknown feedback category blank title; form throttle ends on unmount; unset LUME_TEST_DATABASE_URL skips TestPG silently; settings reset clears units and language in memory; account switch block repeated in six files (shared hook needs Isa OK); brain card isError; insights says learning on first load; useAIQuery late answer; feedback text lost on session end (designed); failed insight dismissal silent; consent silent when behind; fast A to B to A may keep B data; sign out shows other account's workout counts; plan and preferences show saved or failed on sign out; OAuth page stays open after switch; queue.ts switch on-screen content stays until stored.

## Decisions (compressed)
Local Postgres and sandbox keys only. Deploys are Isa's. English only; es and fr untouched. Calorie floor 1500 (1200 female). Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only src/lib/billing/purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Rows 16-17 rollback is forward fix only. Unknown food figures show en dash, never 0. Writes kept on 5xx, 429, 408, timeout, lost connection or 401. Step key separate from Idempotency-Key. Jev advisory only, never mentioned to Claude Code. No shared account-switch helper or shared number parser without Isa's approval. Keyed sessions: key={session} via useSyncExternalStore plus storeInSession. Number inputs: no per-screen parser; comma fixes stay one line each until approval.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin. jest --ci, never -u. LUME_TEST_DATABASE_URL on lume_test_local. Timezone mock: Adelaide. Render tests are *.render.test.tsx and mock LoadingSkeleton. Offline, Clerk getToken returns null. zsh does not split variables: use arrays. Held requests must be answered or Jest waits 15s. Wrap account changes in act. Tests never go under src/app.