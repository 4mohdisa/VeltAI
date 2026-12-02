# Lume Loop Notes: Phase 4 (round 973)
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push, merge or switch. Owner steps go to OWNER_CHECKS_phase4.md.

## NEXT
973: method 4 review of notification files for duplicated logic (schedule.ts date helpers vs foodDays.ts and daily.ts; zonedInstant runs twice per reminder). No shared module change without Isa OK.
Then: method 1 on src/app/settings/integrations.tsx.
One method per round. Never two closing checks in a row. Prompts max 5 numbered steps.

## State
BUILT 37 of 39 (row 32 BUILT, owner check pending). Owner check pending: 20, 26, 27, 32. PARTIAL: 9, 23, 31.
Gates: tsc 0 (972). Full Jest 966: 458 suites, 4,255 tests pass (last full run). Go race 49 ok (914).
Exit streak: 7 of 10 clean hunt rounds (952, 953, 954, 957, 967, 969, 970). 950, 955, 956, 958 to 966 do not count. 968 never reported. 971 changed source, does not count. 972 closing check, does not count. 973 review, does not count.

## Limits
Up to 5 numbered steps per prompt (validator). Up to 3 screens or components of one kind. One follow-up per flagged task, then park. No git in prompts. Every prompt states the loop/phase4 branch rule. No simulator until row 23 and soak.

## Blocked on Isa (do not retry)
- Release: apply 20261201000002 to hosted Supabase (backend deploys first).
- Urgent: scan model shuts 1 Dec 2026. Isa runs one live scan, rotates LUME_TEST_GEMINI_API_KEY, clears transcript.
- Launch: Expo SDK 57; Clerk peers expo-auth-session and react-dom; Clerk 2.19.42 vs 2.20.4 pin; nested react-native-screens 4.30.1.
- npm: 35 findings (22 moderate, 12 high, 1 critical). Safe fix decision.
- Server limits: recipe log, saved foods and edits, saved meal create and log.
- Schema: empty fibre saves 0 g until food log fibre is nullable.
- Rulings: scan removed then sign out; 403 vs 404; queue keys, idempotency, pool size, migrations; resend; feedback dedup; queue.ts gap 2; gym exercise unique index; withdrawal; recipe and list step keys; shared number parser; shared account switch hook; screens closing on switch; scan batch refusal; shared list hook and shared double-tap helper; shared date helpers (973).
- Product: custom targets, goal mode, macro split, units persistence; typed 0 macros; template exercise PATCH; blank or '.' macros; pasted -5; 1,234 reads as 1.234; 70abc reads as 70.
- Copy: consent, win back, leaving, paywall terms, retention, legal and FAQ, Summary gym error, withdrawal notice.
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT; onboarding answers cleared on sign in; launch links may drop named screen; pins expo 56.0.24, expo-router 56.2.22; unsent food names in Keychain after sign out.
- Apple, RevenueCat, tooling: Retention access, sandbox, product IDs, push and HealthKit device steps, age rating, demo account, URLs, CI, E2E account, Maestro.
- Owner checks: iPhone Keychain launch; real Clerk sign in, revoked session, 30 min airplane return.

## Row 31
Done: bugs 1, 2, 11, 12, 13, 14, 16, 18, 19, 21, 22; hunts 850 to 943; 944 to 972 fixes and hunts. 971: quiet hours DST fix in firing() (schedule.ts), quietHoursDst.test.ts, 37 tests, 3 zones. 972: named regression test for quiet hours end in a skipped hour (New York 8 March 2026), no source change.
Open bugs: 3 offline launch waits Clerk cache. 4 server 401 on accepted token never ends session. 5 link before gate may open unknown screen. 6 analytics buffer overwritten after failed read. 7 failed Keychain delete ignored. 8 memory-only saves lost if Keychain unreadable. 9 onboarding restarts after failed read. 10 held edits lost after conflict. 11 late session restore tried once. 12 malformed 2xx duplicates (feedback, gym exercise steps, scan confirm). 13 custom targets, goal mode, units memory only.
Ask Lume: 402 shows no answer and loses the question; 403 clears it (parked).
Typed numbers: NumberEntryBar Done label hard-coded English; custom food number fields no length limit; weight and height accept trailing junk.
Exit: 10 clean hunt rounds, all gates green.

## Spotted, not fixed
Scan card cannot explain an over-limit failure (design change). isReadyLog does not check fibre type. Toast after leaving My Meals or SavedMealsList. 403 on covered ai-consent shows Allow. createExercise validates before repeat key. Queue must store switch before content clears. Fast A to B to A may keep B data (not reproduced). Goals plan save after account switch may show wrong account. Barcode answer after teardown still opens sheet (parked). photoScan.render.test.tsx comment points at scan.ts:318, out of date. Save on account details has no double tap guard. Quiet hours sheet not keyed on session (parked). ai-consent: share sheet stays open through account change. Same-frame double tap on privacy AI switch opens consent twice (parked). Same-frame double tap on Export may open two share sheets (check on row 23 device pass). Spring-forward: a time in the skipped hour moves to the first minute after the gap (02:30 fires 03:00 in New York); matches file comment, left as is. Row 23 checks: servings sheet drag, NumberEntryBar refusal, scrim guard, BottomSheet drag; Metro on 8081 may serve stale bundle; lint with import rules; npx expo export. Ref guards copied in six files; shared useSendOnce needs Isa OK. Duplicates: SavedMealsList and RecipesList share session wrapper; account switch block in account.tsx and privacy.tsx (parked). A toggle made while settings cannot be read is undone (intended). A later permission grant schedules on next foreground retry, not same day: confirm if product wants same-day scheduling. A failed device write of notification settings is silent. schedule.ts date helpers overlap foodDays.ts and daily.ts (973 review). zonedInstant runs twice per reminder, about 8 ms each (973 review).

## Parked
savedOffline key removal (en, es, fr together; localeParity needs changing first). Nested react-native-screens dedupe. Today energy card no error; GET /api/food/logs timeout in full runs; 342 console.error, 115 console.warn; ARCHITECTURE.md out of date; saved food and streak freezes bypass queue; 49 id::text queries; 39 npm findings; always-failing edit retries silently; form throttle ends on unmount; unset LUME_TEST_DATABASE_URL skips TestPG silently; account switch block in six files (shared hook needs OK); Strava/WHOOP page stays open on switch; template PATCH; react-test-renderer deprecation (Isa to schedule); onboarding weight and height trailing junk; units persistence via backend (bug 13, needs new route); screen parsers need export OK for direct tests; Account Save double tap guard (duplicate toast only); quiet hours sheet carry-over on account switch.

## Decisions (compressed)
Local Postgres and sandbox keys only. Deploys are Isa's. English only; es and fr untouched. Calorie floor 1500 (1200 female). Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only src/lib/billing/purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Unknown food figures show en dash. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Keyed sessions key={session}. Shared number parser and hooks need Isa's OK. Limit checks use entryLimits.ts. Row 32 BUILT with owner check pending (929). Jev advisory only. 971: method 3 on quiet hours across DST, counted as source change. 972: named regression test, no source change. 973: method 4 review; shared date helpers need Isa OK.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin. jest --ci, never -u. LUME_TEST_DATABASE_URL on lume_test_local. Timezone Adelaide. Render tests are *.render.test.tsx. Held requests must be answered or Jest waits 15s. Wrap account changes in act. Tests never under src/app. zsh: use arrays or xargs. Branch check: read .git/HEAD. Index.bundle 404: entry is expo-router/entry. Food store seeds saved foods: assert unchanged. Metro: not port 8081. Source-text tests pin exact lines: grep src/__tests__ before changing a file. fast-check not installed: use src/__tests__/helpers/seededPick.ts.