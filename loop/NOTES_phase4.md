# Lume Loop Notes: Phase 4 (round 956)
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push, merge or switch. Owner steps go to OWNER_CHECKS_phase4.md.

## NEXT
956: hunt method 1 on src/app/profile/privacy.tsx (AI consent toggle, data export). Fix round if a bug is found.
Then 957: hunt method 3, property tests on the day boundary and streak logic.
Then 958: hunt method 2, random Maestro is deferred to row 23; use a review of the Phase 4 diff for regressions instead.
One method per round. Never two closing checks in a row.

## State
BUILT 37 of 39 (row 32 BUILT, owner check pending). Owner check pending: 20, 26, 27, 32. PARTIAL: 9, 23, 31.
Gates: tsc 0 (955). Related Jest 955: 362 suites, 2,840 tests pass. Full Jest 952b: 453 suites, 4,166 tests pass. Go race 49 ok (914).
Exit streak: 3 of 10 clean hunt rounds (952, 953, 954). 950 found a bug, and 955 changed code, so neither counts.

## Limits
Max 8 numbered steps per prompt. Up to 3 screens or components of one kind. One follow-up per flagged task, then park. No git in prompts. Every prompt states the loop/phase4 branch rule. No simulator until row 23 and soak.

## Blocked on Isa (do not retry)
- Release: apply 20261201000002 to hosted Supabase (backend deploys first).
- Urgent: scan model shuts 1 Dec 2026. Isa runs one live scan, rotates LUME_TEST_GEMINI_API_KEY, clears transcript.
- Launch: Expo SDK 57 (Hermes memory); Clerk peers expo-auth-session and react-dom; Clerk 2.19.42 vs 2.20.4 pin; nested react-native-screens 4.30.1.
- npm: 35 findings (22 moderate, 12 high, 1 critical). Safe fix decision.
- Server limits: recipe log, saved foods and edits, saved meal create and log.
- Schema: empty fibre saves 0 g until food log fibre is nullable.
- Rulings: scan removed then sign out; 403 vs 404; queue keys, idempotency, pool size, migrations; resend; feedback dedup; queue.ts gap 2; gym exercise unique index; withdrawal; recipe and list step keys; shared number parser (export or change, needs OK); shared account switch hook; screens closing on switch; scan batch refusal.
- Product: custom targets, goal mode, macro split, units persistence; typed 0 macros; template exercise PATCH; blank or '.' macros; pasted -5; 1,234 reads as 1.234; 70abc reads as 70.
- Copy: consent, win back, leaving, paywall terms, retention, legal and FAQ, Summary gym error, withdrawal notice.
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT; onboarding answers cleared on sign in; launch links may drop named screen; pins expo 56.0.24, expo-router 56.2.22; unsent food names in Keychain after sign out.
- Apple, RevenueCat, tooling: Retention access, sandbox, product IDs, push and HealthKit device steps, age rating, demo account, URLs, CI, E2E account, Maestro.
- Owner checks: iPhone Keychain launch; real Clerk sign in, revoked session, 30 min airplane return.

## Row 31
Done: bugs 11, 12, 13, 14, 16, 18, 19, 20, 22; bug 21 SavedMealsList (944) and RecipesList (945); hunts 850 to 943; 942 full Jest clean; 941 trackScanStart null answer; 940 fallbackSyncScan malformed answer; 937 poll 'ready' with bad fields; 936 scan start with no log_id; 935 photo-capture double tap; 934 barcode-scan; 930 to 933 limit checks, day refresh, mocks; 939 test fix; 947 savedMeals.list mock; 948 delete account double tap; 950 account name saved before server accepted it; 951 checkpoint clean; 952 Goals save hunt, no bug; 952b gates clean; 953 entry limit property tests, no bug; 954 Notifications settings hunt, no bug; 955 overEntryLimit NaN and Infinity guard (bug fixed, 24 tests).
Open bugs: 1 offline launch waits Clerk cache. 2 server 401 on accepted token never ends session. 3 link before gate may open unknown screen. 4 analytics buffer overwritten after failed read. 5 failed Keychain delete ignored. 6 memory-only saves lost if Keychain unreadable. 7 onboarding restarts after failed read. 8 held edits lost after conflict. 9 late session restore tried once. 10 malformed 2xx duplicates (feedback, gym exercise steps, scan confirm). 20 custom targets, goal mode, units memory only.
Ask Lume: 402 shows no answer and loses the question; 403 clears it (parked).
Typed numbers: NumberEntryBar Done label hard-coded English; custom food number fields no length limit; weight and height accept trailing junk (70abc reads as 70).
Exit: 10 clean hunt rounds, all gates green.

## Spotted, not fixed
Toast after leaving My Meals or SavedMealsList. 403 on covered ai-consent shows Allow. createExercise validates before repeat key. Queue must store switch before content clears. Fast A to B to A may keep B data (not reproduced). Goals plan save after account switch may show wrong account. Goal then Activity tapped in the same frame starts two saves (narrow). Barcode answer after teardown still opens sheet (parked 934). photoScan.render.test.tsx comment points at scan.ts:318, out of date. Save on account details has no double tap guard (duplicate toast only). Preferences: late success can close a newly opened sheet (minor). Notification device write failure is silent (rare Keychain case). Quiet hours sheet not keyed on session (account switch, parked). Row 23 checks: servings sheet drag, NumberEntryBar refusal, scrim guard, BottomSheet drag; Metro on 8081 (not ours) may serve stale bundle; lint with import rules; npx expo export. Create-saved-meal items not checked against per-entry limit.

## Parked
savedOffline key removal (en, es, fr together; localeParity needs changing first). Nested react-native-screens dedupe. Today energy card no error; GET /api/food/logs timeout in full runs; 342 console.error, 115 console.warn; ARCHITECTURE.md out of date; saved food and streak freezes bypass queue; 49 id::text queries; 39 npm findings; always-failing edit retries silently; form throttle ends on unmount; unset LUME_TEST_DATABASE_URL skips TestPG silently; account switch block in six files (shared hook needs OK); Strava/WHOOP page stays open on switch; template PATCH; react-test-renderer deprecation (Isa to schedule); onboarding weight and height trailing junk; units persistence via backend (bug 20, needs new route); screen parsers (parseDecimal, the two num functions, sanitise) need export OK for direct tests.

## Decisions (compressed)
Local Postgres and sandbox keys only. Deploys are Isa's. English only; es and fr untouched. Calorie floor 1500 (1200 female). Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only src/lib/billing/purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Unknown food figures show en dash. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Keyed sessions key={session}. Shared number parser and hooks need Isa's OK. Limit checks use entryLimits.ts. Row 32 BUILT with owner check pending (929). Jev advisory only. 956: Privacy hunt chosen (matches handover and latest report).

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin. jest --ci, never -u. LUME_TEST_DATABASE_URL on lume_test_local. Timezone Adelaide. Render tests are *.render.test.tsx. Held requests must be answered or Jest waits 15s. Wrap account changes in act. Tests never under src/app. zsh: use arrays or xargs. Branch check: read .git/HEAD. Index.bundle 404: entry is expo-router/entry. Food store seeds saved foods: assert unchanged. Metro: not port 8081. Source-text tests pin exact lines: grep src/__tests__ before changing a file. fast-check not installed: use src/__tests__/helpers/seededPick.ts.