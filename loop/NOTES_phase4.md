# Lume Loop Notes: Phase 4 (round 934)
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push, merge or switch branches. Owner steps go to OWNER_CHECKS_phase4.md.

## NEXT
Round 934: hunt round on the next food screen (not yet covered by rounds 850 to 933).
Round 935: hunt round or closing check (not two closing checks in a row).

## State
BUILT 37 of 39 (row 32 BUILT with owner check pending, 929). Owner check pending: 20, 26, 27, 32. PARTIAL: 9, 23, 31.
Last gates: tsc 0 (932). Last full Jest 929: 451 suites, 4,131 tests. Go race 49 ok (914). Clean hunt rounds: 0 of 10.

## Limits
Max 5 numbered steps per prompt. One screen or component per prompt. One follow-up per flagged task, then park. No git in prompts. Branch rule in every prompt. No simulator until row 23 and soak. Go checkpoints use -count=1.

## Blocked on Isa (do not retry)
- Release: apply 20261201000002 to hosted Supabase before row 31 item 3. Backend deploys before app.
- Urgent: scan model shuts 1 Dec 2026. Isa runs one live scan, rotates LUME_TEST_GEMINI_API_KEY, clears transcript.
- Launch (row 32): Expo SDK 57 for Hermes memory. Clerk peers expo-auth-session and react-dom. Clerk 2.19.42 vs 2.20.4 pin. Nested react-native-screens 4.30.1.
- npm: 35 audit findings (22 moderate, 12 high, 1 critical). Needs a safe fix decision.
- Server limits: recipe log, saved foods, saved food edits and saved meal log have no per-entry limit on the server.
- Schema: empty fibre saves 0 g until food log fibre is nullable.
- Rulings: scan removed then sign out; 403 vs 404 for others' food; queue keys, idempotency, pool size, migrations; resend (keep); feedback dedup; queue.ts gap 2; gym exercise unique index; withdrawal; recipe and list step keys; shared number parser; shared account switch hook; screens closing on account switch; scan batch refusal.
- Product: custom targets, goal mode, macro split, units persistence; typed 0 macros save as 0; template exercise PATCH cannot clear optional fields; blank or '.' macros save as 0; pasted -5 saves as 0; 1,234 reads as 1.234.
- Copy: consent, win back, leaving, paywall terms, retention, legal and FAQ, Summary gym error, withdrawal notice.
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT; onboarding answers cleared on sign in; launch links may drop named screen; pins expo 56.0.24, expo-router 56.2.22; unsent food names in Keychain after sign out.
- Apple, RevenueCat, tooling: Retention access, sandbox, product IDs, push and HealthKit device steps, age rating, demo account, URLs, CI, E2E account, Maestro.
- Owner checks: iPhone Keychain launch; real Clerk sign in, revoked session, 30 min airplane return.

## Row 31
Done: bugs 12, 13, 14, 16, 18, 19, 20; hunt rounds 850 to 922; limit and comma fixes; 923 capture; 924 checkpoint clean; 925 Group 1; 927 Group 2; 928 Group 3; 930 food detail item editor limit check; 931 saved meals log limit check; 932 day refresh after saved meal or recipe log; 933 sibling test mocks for foodLogs.list (done, warnings gone). 934 hunt src/app/food/barcode-scan.tsx: 1 bug fixed (a malformed 2xx barcode answer opened a nameless sheet whose save threw, or threw in the mapping and left the lookup stuck; now a failed lookup with Retry, scan.ts isBarcodeAnswer).
Open bugs: 1 offline launch (waits Clerk cache). 2 server 401 on accepted token never ends session. 3 link before gate may open unknown screen. 4 analytics buffer overwritten after failed read. 5 failed Keychain delete ignored. 6 memory-only saves lost if Keychain unreadable. 7 onboarding restarts after failed read. 8 held edits lost after conflict. 9 late session restore tried once. 10 malformed 2xx duplicates (feedback, gym exercise steps, scan confirm). 20 custom targets, goal mode, units memory only.
Ask Lume: 402 shows no answer and loses the question; 403 clears it (parked).
Typed-number leftovers: 1,234 reads as 1.234; weight and height accept trailing junk (70abc reads as 70); typed 0 macros save as 0; pasted -5 saves as 0; blank or '.' macros save as 0; NumberEntryBar Done label hard-coded English; custom food number fields have no length limit.
Exit: 10 clean hunt rounds, all gates green.

## Spotted, not fixed
Saved meal create does not check items against the per-entry limit, so an over-limit meal can be saved and never logged. Toast after leaving My Meals or SavedMealsList. 403 on covered ai-consent shows Allow. createExercise validates before repeat key. Queue must store a switch before content clears (needs queue.ts). Fast A to B to A may keep B's data (not reproduced). Goals plan save after account switch may show wrong account. Servings sheet drag, NumberEntryBar refusal, scrim guard and BottomSheet drag need a device or simulator check in row 23. Metro on 8081 (not ours, PID 71538) may serve a stale bundle (row 23). Row 23 checklist also needs: lint with import rules on, npx expo export (last clean 924/925).
Barcode scan: a lookup answered after the scanner was torn down (sign out or expired session mid lookup) still opens the detail sheet; not reachable by the user (fullScreenModal, overlay covers Close), parked 934.
Out of order loads in SavedMealsList and RecipesList (focus load vs after-log load): needs a request counter, parked.
recipeLog.limits.render.test.tsx renders My Meals without mocking savedMeals.list: logs 'savedMeals.list failed' twice (flagged twice, parked 934).

## Parked
Nested react-native-screens 4.30.1 (dedupe not retried, flagged twice). Today energy card no error; GET /api/food/logs timeout in full runs; 342 console.error, 115 console.warn; ARCHITECTURE.md out of date; saved food and streak freezes bypass queue; 49 id::text queries; 39 npm findings; always-failing edit retries silently; form throttle ends on unmount; unset LUME_TEST_DATABASE_URL skips TestPG silently; account switch block repeated in six files (shared hook needs Isa OK); Strava/WHOOP page stays open on account switch; template-exercise PATCH cannot clear optional fields; react-test-renderer deprecation (Isa to schedule); onboarding weight and height readers accept trailing junk; simulator launch for row 32 moved to row 23.

## Decisions (compressed)
Local Postgres and sandbox keys only. Deploys are Isa's. English only; es and fr untouched. Calorie floor 1500 (1200 female). Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only src/lib/billing/purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Unknown food figures show en dash, never 0. Writes kept on 5xx, 429, 408, timeout, lost connection or 401. Keyed sessions: key={session}. Double send guard: sending ref cleared in finally. Shared number parser and shared hooks need Isa's OK, so fixes stay local. Limit checks use src/lib/food/entryLimits.ts. Row 32 BUILT with owner check pending (929). Day refresh after a log re-reads the same day with hydrateFoodLog (932). Jev advisory only, never mentioned to Claude Code.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin. jest --ci, never -u. LUME_TEST_DATABASE_URL on lume_test_local. Timezone mock: Adelaide. Render tests are *.render.test.tsx. Held requests must be answered or Jest waits 15s. Wrap account changes in act. Tests never go under src/app. zsh does not split variables: use arrays or xargs. Branch check: read .git/HEAD, never run git. Loop rejects prompts with more than 5 numbered steps or more than one screen. Index.bundle returns 404: entry is expo-router/entry. Food store seeds saved foods: assert unchanged, not empty. Metro: use another port, not 8081.