# Lume Loop Notes: Phase 4 (round 938)
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push, merge or switch. Owner steps go to OWNER_CHECKS_phase4.md.

## NEXT
938: checkpoint (full tsc and full Jest, no file changes). Report failures; fix in 939.
939: fallbackSyncScan answer shape in scan.ts. A malformed answer must not save a food named undefined. Same pattern as 937 (shared withFields or isReadyLog helper, existing failed card).
Then: trackScanStart null start answer (mutations.ts).
Never two closing checks in a row.

## State
BUILT 37 of 39 (row 32 BUILT, owner check pending, 929). Owner check pending: 20, 26, 27, 32. PARTIAL: 9, 23, 31.
Gates: tsc 0 (936). Last full Jest 929: 451 suites, 4,131 tests. Go race 49 ok (914). Clean hunt rounds: 0 of 10.

## Limits
Max 5 numbered steps per prompt. Up to 3 screens of one kind. One follow-up per flagged task, then park. No git in prompts. No simulator until row 23 and soak.

## Blocked on Isa (do not retry)
- Release: apply 20261201000002 to hosted Supabase before row 31 item 3. Backend deploys first.
- Urgent: scan model shuts 1 Dec 2026. Isa runs one live scan, rotates LUME_TEST_GEMINI_API_KEY, clears transcript.
- Launch: Expo SDK 57 (Hermes memory); Clerk peers expo-auth-session and react-dom; Clerk 2.19.42 vs 2.20.4; nested react-native-screens 4.30.1.
- npm: 35 findings (22 moderate, 12 high, 1 critical). Safe fix decision.
- Server limits: recipe log, saved foods, saved food edits, saved meal log.
- Schema: empty fibre saves 0 g until food log fibre is nullable.
- Rulings: scan removed then sign out; 403 vs 404; queue keys, idempotency, pool size, migrations; resend (keep); feedback dedup; queue.ts gap 2; gym exercise unique index; withdrawal; recipe and list step keys; shared number parser; shared account switch hook; screens closing on switch; scan batch refusal.
- Product: custom targets, goal mode, macro split, units persistence; typed 0 macros; template exercise PATCH; blank or '.' macros; pasted -5; 1,234 reads as 1.234.
- Copy: consent, win back, leaving, paywall terms, retention, legal and FAQ, Summary gym error, withdrawal notice.
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT; onboarding answers cleared on sign in; launch links may drop named screen; pins expo 56.0.24, expo-router 56.2.22; unsent food names in Keychain after sign out.
- Apple, RevenueCat, tooling: Retention access, sandbox, product IDs, push and HealthKit device steps, age rating, demo account, URLs, CI, E2E account, Maestro.
- Owner checks: iPhone Keychain launch; real Clerk sign in, revoked session, 30 min airplane return.

## Row 31
Done: bugs 11, 12, 13, 14, 16, 18, 19, 20; hunts 850 to 934; 934 barcode-scan (malformed 2xx is a failed lookup); 935 photo-capture double tap; 936 scan start with no log_id fails at once; 937 poll 'ready' with missing or wrong fields shows Scan failed (isReadyLog, isFilledText); limit and comma fixes; checkpoint 924; Groups 1 to 3 (925, 927, 928); 930 to 933 limit checks, day refresh, mocks.
Open bugs: 1 offline launch waits Clerk cache. 2 server 401 on accepted token never ends session. 3 link before gate may open unknown screen. 4 analytics buffer overwritten after failed read. 5 failed Keychain delete ignored. 6 memory-only saves lost if Keychain unreadable. 7 onboarding restarts after failed read. 8 held edits lost after conflict. 9 late session restore tried once. 10 malformed 2xx duplicates (feedback, gym exercise steps, scan confirm). 20 custom targets, goal mode, units memory only. 22 fallbackSyncScan saves undefined food name on malformed answer (939).
Ask Lume: 402 shows no answer and loses the question; 403 clears it (parked).
Typed numbers: NumberEntryBar Done label hard-coded English; custom food number fields no length limit; weight and height accept trailing junk (70abc reads as 70).
Exit: 10 clean hunt rounds, all gates green.

## Spotted, not fixed
trackScanStart (mutations.ts) throws on null start answer; sync catches it, dev warning only, pending entry left in pendingMealCreates. Saved meal create skips per-entry limit (over-limit meal saves, never logs). Toast after leaving My Meals or SavedMealsList. 403 on covered ai-consent shows Allow. createExercise validates before repeat key. Queue must store switch before content clears (queue.ts). Fast A to B to A may keep B data (not reproduced). Goals plan save after account switch may show wrong account. Row 23 checks: servings sheet drag, NumberEntryBar refusal, scrim guard, BottomSheet drag; Metro on 8081 (not ours, PID 71538) may serve stale bundle; lint with import rules; npx expo export. Barcode scan answer after scanner teardown still opens sheet (parked 934). Out of order loads in SavedMealsList and RecipesList (needs request counter). recipeLog.limits.render.test.tsx renders My Meals without mocking savedMeals.list (parked).

## Parked
Nested react-native-screens dedupe (flagged twice). Today energy card no error; GET /api/food/logs timeout in full runs; 342 console.error, 115 console.warn; ARCHITECTURE.md out of date; saved food and streak freezes bypass queue; 49 id::text queries; 39 npm findings; always-failing edit retries silently; form throttle ends on unmount; unset LUME_TEST_DATABASE_URL skips TestPG silently; account switch block in six files (shared hook needs OK); Strava/WHOOP page stays open on switch; template PATCH; react-test-renderer deprecation (Isa to schedule); onboarding weight and height trailing junk.

## Decisions (compressed)
Local Postgres and sandbox keys only. Deploys are Isa's. English only; es and fr untouched. Calorie floor 1500 (1200 female). Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only src/lib/billing/purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Unknown food figures show en dash. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Keyed sessions key={session}. Shared number parser and hooks need Isa's OK. Limit checks use entryLimits.ts. Row 32 BUILT with owner check pending (929). Jev advisory only. Loop caps prompts at 5 steps. 937: poll fix chosen over hunt round (concrete reported bug). 938: checkpoint run as the loop note requires; fallbackSyncScan (Jev top pick) moved to 939 because a checkpoint must change no files.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin. jest --ci, never -u. LUME_TEST_DATABASE_URL on lume_test_local. Timezone Adelaide. Render tests are *.render.test.tsx. Held requests must be answered or Jest waits 15s. Wrap account changes in act. Tests never under src/app. zsh: use arrays or xargs. Branch check: read .git/HEAD. Index.bundle 404: entry is expo-router/entry. Food store seeds saved foods: assert unchanged. Metro: not port 8081.