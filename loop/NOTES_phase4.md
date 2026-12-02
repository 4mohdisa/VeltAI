# Lume Loop Notes: Phase 4 (round 927)
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push, merge or switch branches. Owner steps go to OWNER_CHECKS_phase4.md.

## NEXT
Round 927: row 32 step 3 (Group 2 of LAUNCH_ERRORS.md, up to 8 items, safe local fixes only). Round 928: row 32 step 4 (Group 3). Row 32 returns to the soak once BUILT. Then row 31 resumes: food detail item editor limit check, saved meals log limit check. Never two closing-check rounds in a row.

## State
BUILT 36 of 39. Owner check pending: 20, 26, 27. PARTIAL: 9, 23, 31, 32.
Last gates: tsc 0 (926). Last full Jest at 925: 451 suites, 4,131 tests, all pass. Go race 49 ok (914).
Clean hunt rounds: 0 of 10.
Launch capture (923): 24 items in LAUNCH_ERRORS.md. Group 1 done (925, items 1 to 8 FIXED or OPEN). Round 926 follow-up: item 12 version fixed, nested copy OPEN and parked.

## Limits
Max 5 numbered steps per prompt. One screen or component per prompt. One follow-up per flagged task, then park. No git in prompts. Branch rule in every prompt. No simulator until row 23 and soak. Go checkpoints use -count=1.

## Blocked on Isa (do not retry)
- Release: apply 20261201000002 to hosted Supabase before row 31 item 3. Backend deploys before app.
- Urgent: scan model shuts 1 Dec 2026. Isa runs one live scan, rotates LUME_TEST_GEMINI_API_KEY, clears transcript.
- Launch (row 32): Expo SDK 57 move for Hermes V1 regression. Clerk peers expo-auth-session and react-dom (also duplicate SDK 57 modules). Clerk pin: installed 2.19.42 vs 2.20.4. Isa to paste the exact launch errors he sees.
- npm: 35 audit findings (22 moderate, 12 high, 1 critical), needs a safe fix decision.
- Server limits: recipe log and saved foods have no per-entry limit (Isa to decide).
- Schema: empty fibre saves 0 g until food log fibre is nullable.
- Rulings: scan removed then sign out; 403 vs 404 for others' food; queue keys, idempotency, pool size, migrations; resend (keep); feedback dedup; queue.ts gap 2; gym exercise unique index; withdrawal; recipe and list step keys; shared number parser; shared account switch hook; screens closing on account switch; scan batch refusal.
- Product: custom targets, goal mode, macro split, units persistence; typed 0 macros save as 0; template exercise PATCH cannot clear optional fields; blank or '.' macros save as 0; pasted -5 saves as 0; 1,234 reads as 1.234.
- Copy: consent, win back, leaving, paywall terms, retention, legal and FAQ, Summary gym error, withdrawal notice.
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT; onboarding answers cleared on sign in; launch links may drop named screen; pins expo 56.0.24, expo-router 56.2.22; unsent food names in Keychain after sign out.
- Apple, RevenueCat, tooling: Retention access, sandbox, product IDs, push and HealthKit device steps, age rating, demo account, URLs, CI, E2E account, Maestro.
- Owner checks: iPhone Keychain launch; real Clerk sign in, revoked session, 30 min airplane return.

## Row 31
Done: bugs 12, 13, 14, 16, 18, 19, 20; hunt rounds 850 to 914; 913 label scan minus, length limit 6, lone point fibre; 914 Go race clean; 915 label scan refuses over-limit entries; 917 scan confirm refuses whole batch over limit; 918 recipe log refuses over-limit totals; 919 quick add refuses over 20,000 kcal; 920 onboarding height cm comma; 921 custom food over-limit refused; 922 custom food calories accepts comma decimal; 923 row 32 capture; 924 checkpoint clean; 925 row 32 step 2 Group 1; 926 step 2 follow-up (parked leftovers).
Open bugs: 1 offline launch (waits Clerk cache). 2 server 401 on accepted token never ends session. 3 link before gate may open unknown screen. 4 analytics buffer overwritten after failed read. 5 failed Keychain delete ignored. 6 memory-only saves lost if Keychain unreadable. 7 onboarding restarts after failed read. 8 held edits lost after conflict. 9 late session restore tried once. 10 malformed 2xx duplicates (feedback, gym exercise steps, scan confirm). 20 custom targets, goal mode, units memory only.
Ask Lume: 402 shows no answer and loses the question; 403 clears it (parked).
Typed-number leftovers: 1,234 reads as 1.234 (parser parked); weight and height readers accept trailing junk (70abc reads as 70); typed 0 macros save as 0 (Isa question); pasted -5 macro saves as 0; blank or '.' macros save as 0 on label scan; NumberEntryBar Done label hard-coded English; custom food number fields have no length limit.
Limit checks: open are food detail item editor and saved meals log (parked behind row 32).
Exit: 10 clean hunt rounds, all gates green.

## Spotted, not fixed
Toast after leaving My Meals or SavedMealsList (minor). 403 on covered ai-consent shows Allow. createExercise validates before repeat key. Queue must store a switch before on-screen content clears (needs queue.ts). Fast A to B to A may keep B's data (not reproduced). Goals plan save after account switch may show wrong account. Servings sheet drag, NumberEntryBar refusal, scrim guard and BottomSheet drag need a device or simulator check in row 23. Metro on 8081 (not ours, PID 71538) may serve a stale bundle (row 23).

## Parked
Nested react-native-screens 4.30.1 inside expo-router (cause: npm kept lockfile entry; dedupe not retried, flagged twice). Today energy card no error; GET /api/food/logs timeout in full runs; 342 console.error, 115 console.warn; ARCHITECTURE.md out of date; saved food and streak freezes bypass queue; 49 id::text queries; 39 npm findings; always-failing edit retries silently; form throttle ends on unmount; unset LUME_TEST_DATABASE_URL skips TestPG silently; account switch block repeated in six files (shared hook needs Isa OK); Strava/WHOOP page stays open on account switch; template-exercise PATCH cannot clear optional fields; react-test-renderer deprecation notice (Isa to schedule); onboarding weight and height readers accept trailing junk; simulator launch for row 32 moved to row 23; expo-doctor count may be stale after the screens change (re-run in row 32 final).

## Decisions (compressed)
Local Postgres and sandbox keys only. Deploys are Isa's. English only; es and fr untouched. Calorie floor 1500 (1200 female). Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only src/lib/billing/purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Unknown food figures show en dash, never 0. Writes kept on 5xx, 429, 408, timeout, lost connection or 401. Keyed sessions: key={session}. Double send guard: sending ref cleared in finally. Shared number parser and shared hooks need Isa's OK, so fixes stay local. Limit checks use src/lib/food/entryLimits.ts. Round 926: follow-up flagged again, leftovers parked. Jev advisory only, never mentioned to Claude Code.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin. jest --ci, never -u. LUME_TEST_DATABASE_URL on lume_test_local. Timezone mock: Adelaide. Render tests are *.render.test.tsx. Held requests must be answered or Jest waits 15s. Wrap account changes in act. Reanimated mock re-creates shared values each render: record withTiming via jest.mock of 'react-native-reanimated/mock'. Fire gestures with react-native-gesture-handler/jest-utils (fling velocity over 800). Tests never go under src/app. zsh does not split variables: use arrays or xargs. Branch check: read .git/HEAD, never run git. Loop rejects prompts with more than 5 numbered steps or more than one screen. Index.bundle returns 404: entry is expo-router/entry. Food store seeds saved foods: assert unchanged, not empty. Metro: use another port, not 8081.