# Lume Loop Notes: Phase 4 (round 981)
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push, merge or switch. Owner steps go to OWNER_CHECKS_phase4.md.

## NEXT
981: method 2 (property tests on unit conversion and macro rounding, new file next to streakDayBoundary.properties). Then method 3 on the next target. One method per round. Never two closing checks in a row. Prompts max 8 numbered steps (Isa's 26 Nov override), max 3 screens of one kind.

## State
BUILT 37 of 39 (row 32 BUILT, owner check pending). Owner check pending: 20, 26, 27, 32. PARTIAL: 9, 23, 31.
Gates: tsc 0 (980 integrations change). Full Jest 979: 464 suites, 4,308 tests pass. Go race 49 ok (914).
Exit streak: 7 of 10 clean hunt rounds (952, 953, 954, 957, 967, 969, 970). 979 checkpoint, no count. 980 changed code (integrations onConnect fix), counted as a fix round, not clean. 981 pending.

## Limits
Up to 8 numbered steps per prompt. Up to 3 screens or components of one kind. One follow-up per flagged task, then park. No git in prompts. No simulator until row 23 and soak.

## Blocked on Isa (do not retry)
- Release: apply 20261201000002 to hosted Supabase (backend deploys first).
- Urgent: scan model shuts 1 Dec 2026. Isa runs one live scan, rotates LUME_TEST_GEMINI_API_KEY, clears transcript.
- Launch: Expo SDK 57; Clerk peers expo-auth-session and react-dom; Clerk 2.19.42 vs 2.20.4 pin; nested react-native-screens 4.30.1.
- npm: 35 findings (22 moderate, 12 high, 1 critical). Safe fix decision.
- Server limits: recipe log, saved foods and edits, saved meal create and log.
- Schema: empty fibre saves 0 g until food log fibre is nullable.
- Rulings: scan removed then sign out; 403 vs 404; queue keys, idempotency, pool size, migrations; resend; feedback dedup; queue.ts gap 2; gym exercise unique index; withdrawal; recipe and list step keys; shared number parser; shared account switch hook; screens closing on switch; scan batch refusal; shared list hook; shared double-tap helper (useSendOnce); shared date helpers (daily.ts dayKey via wallClock; one UTC addDays module); relativeTime vs ago merge.
- Product: custom targets, goal mode, macro split, units persistence; typed 0 macros; template exercise PATCH; blank or '.' macros; pasted -5; 1,234 reads as 1.234; 70abc reads as 70.
- Copy: consent, win back, leaving, paywall terms, retention, legal and FAQ, Summary gym error, withdrawal notice, profile.integrations.syncTimeUnknown es and fr text.
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT; onboarding answers cleared on sign in; launch links may drop named screen; pins expo 56.0.24, expo-router 56.2.22; unsent food names in Keychain after sign out; same-day notification scheduling after a late permission grant.
- Apple, RevenueCat, tooling: Retention access, sandbox, product IDs, push and HealthKit device steps, age rating, demo account, URLs, CI, E2E account, Maestro.
- Owner checks: iPhone Keychain launch; real Clerk sign in, revoked session, 30 min airplane return.

## Row 31
Done: bugs 1, 2, 11, 12, 13, 14, 16, 18, 19, 21, 22; hunts 850 to 943; 944 to 980 fixes, hunts, reviews and checkpoint. 980: Strava and WHOOP Connect now treats a lume://integrations/<provider>/error return as a failure (toast, no connection logged), with tests for success, error and cancel.
Open bugs: 3 offline launch waits Clerk cache. 4 server 401 on accepted token never ends session. 5 link before gate may open unknown screen. 6 analytics buffer overwritten after failed read. 7 failed Keychain delete ignored. 8 memory-only saves lost if Keychain unreadable. 9 onboarding restarts after failed read. 10 held edits lost after conflict. 11 late session restore tried once. 12 malformed 2xx duplicates (feedback, gym exercise steps, scan confirm). 13 custom targets, goal mode, units memory only.
Ask Lume: 402 shows no answer and loses the question; 403 clears it (parked).
Typed numbers: NumberEntryBar Done label hard-coded English; custom food number fields no length limit; weight and height accept trailing junk.
Exit: 10 clean hunt rounds, all gates green.

## Spotted, not fixed
Integrations: two same-frame taps on Connect open a second sign in page (needs useSendOnce OK). Strava and WHOOP error return does not say why it failed (refused, expired, server fault); a more specific message needs a backend change. Android: check whether the browser closes on the error return (row 23). Refused Strava login on device (row 23). Scan card cannot explain an over-limit failure (design change). isReadyLog does not check fibre type. Toast after leaving My Meals or SavedMealsList. 403 on covered ai-consent shows Allow. createExercise validates before repeat key. Queue must store switch before content clears. Fast A to B to A may keep B data (not reproduced). Goals plan save after account switch may show wrong account. Barcode answer after teardown still opens sheet (parked). photoScan.render.test.tsx comment points at scan.ts:318, out of date. Save on account details has no double tap guard. Quiet hours sheet not keyed on session (parked). ai-consent: share sheet stays open through account change. Same-frame double tap on privacy AI switch opens consent twice (parked). Same-frame double tap on Export may open two share sheets (check on row 23). Spring-forward: a time in the skipped hour fires at the first minute after the gap; matches file comment. Row 23 checks: servings sheet drag, NumberEntryBar refusal, scrim guard, BottomSheet drag; Metro on 8081 may serve stale bundle; lint with import rules; npx expo export. Ref guards copied in six files. Duplicates: SavedMealsList and RecipesList share session wrapper; account switch block in account.tsx and privacy.tsx (parked). A toggle made while settings cannot be read is undone (intended). A later permission grant schedules on next foreground retry, not same day. A failed device write of notification settings is silent. zonedInstant steps minute by minute through a gap (fine at this size). Notifications plan in UTC when the device zone cannot be read. Preferences saving spinner is shared across sheets. Hermes date parsing can differ from Node for non-ISO strings (only matters if server sends non-ISO). relativeTime in BrainProfileCard.tsx overlaps ago() (merge needs shared helper and Isa's OK). Unused key settings.accountDetails.savedOffline (en, es, fr together; es and fr off limits).

## Parked
savedOffline key removal (see above). Nested react-native-screens dedupe. Today energy card no error; GET /api/food/logs timeout in full runs; 342 console.error, 115 console.warn; ARCHITECTURE.md out of date; saved food and streak freezes bypass queue; 49 id::text queries; 39 npm findings; always-failing edit retries silently; form throttle ends on unmount; unset LUME_TEST_DATABASE_URL skips TestPG silently; account switch block in six files (shared hook needs OK); template PATCH; react-test-renderer deprecation (Isa to schedule); onboarding weight and height trailing junk; units persistence via backend (bug 13, needs new route); screen parsers need export OK for direct tests; Account Save double tap guard (duplicate toast only); quiet hours sheet carry-over on account switch; Strava and WHOOP page closes on switch (checked at 978, one comment move, no behaviour change).

## Decisions (compressed)
Local Postgres and sandbox keys only. Deploys are Isa's. English only; es and fr untouched. Calorie floor 1500 (1200 female). Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only src/lib/billing/purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Unknown food figures show en dash. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Keyed sessions key={session}. Shared number parser, hooks and date helpers need Isa's OK. Limit checks use entryLimits.ts. Row 32 BUILT with owner check pending (929). Jev advisory only. 980: integrations onConnect error return fix accepted, no follow-up. 981: method 2 property tests on conversion and rounding.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin. jest --ci, never -u. LUME_TEST_DATABASE_URL on lume_test_local. Timezone Adelaide. Render tests are *.render.test.tsx. Held requests must be answered or Jest waits 15s. Wrap account changes in act. Tests never under src/app. zsh: use arrays or xargs. Branch check: read .git/HEAD. Index.bundle 404: entry is expo-router/entry. Food store seeds saved foods: assert unchanged. Metro: not port 8081. Source-text tests pin exact lines: grep src/__tests__ before changing a file. fast-check not installed: use src/__tests__/helpers/seededPick.ts. With the React Compiler, key={session} wrapper can break profileEmptyStates mock; use in-render reset (askedAs pattern). macOS has no timeout command: use perl -e 'alarm N; exec @ARGV'.
