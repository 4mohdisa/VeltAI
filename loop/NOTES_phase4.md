# Lume Loop Notes: Phase 4 (round 1013)
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push, merge or switch. Owner steps go to OWNER_CHECKS_phase4.md.

## NEXT
1013: grep left() in mutations.ts; find the first function with a late-success path after an A to B switch and no test. Write a SessionSwitch test; fix only if it shows a real bug.
1014: energy.ts useApi (line 17): late answer after A to B switch and stuck spinner.
1015: gymSchedule.ts useApi revalidate (lines 113 to 121): failure after switch away and back.

## State
BUILT 37 of 39. Owner check pending: 20, 26, 27, 32. PARTIAL: 9, 23, 31.
Gates at 1012: tsc 0 errors. Checkpoint 1006: 476 suites, 4,356 tests pass. Go race 49 ok.
Exit streak: 1009 to 1012 clean. Need 10 contiguous clean rounds.
Bugs fixed with render or session tests: 997 to 1008 (double taps, delete spinner).

## Limits
Prompts: max 5 numbered steps (the loop rejects more), up to 3 screens of one kind. One follow-up per flagged task, then park. No git in prompts. Simulator and Maestro only in rows 23 and 31 (Maestro not installed). Never port 8081.

## Blocked on Isa (do not retry)
- Macro split: deriveTargets.ts and derive.go change together.
- goals.source: Profile plan save sends 'onboarding' (mutations.ts:790).
- Release: apply 20261201000002 to hosted Supabase (backend first).
- Urgent: scan model shuts 1 Dec 2026. Isa runs one live scan and rotates LUME_TEST_GEMINI_API_KEY.
- Launch: Expo SDK 57; Clerk peers and pin; nested react-native-screens 4.30.1; npm 35 findings.
- Server limits: recipe log, saved foods and edits, saved meal create and log.
- Schema: empty fibre saves 0 g until food log fibre is nullable.
- Shared helpers (need OK): useSendOnce (about a dozen local guards), number parser, date helpers, account switch hook, list hook, relativeTime vs ago, queue keys, screen parsers export.
- Product: custom targets, goal mode, macro split, units persistence, typed 0 macros, template PATCH, blank macros, pasted -5, 1,234 reads as 1.234, 70abc reads as 70, energy card: failed read looks like empty day.
- Copy (es and fr off limits): consent, win back, leaving, paywall terms, retention, legal and FAQ, Summary gym error, withdrawal notice, profile.integrations.syncTimeUnknown.
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT; onboarding answers cleared on sign in; pins expo 56.0.24, expo-router 56.2.22; unsent food names in Keychain after sign out; same-day notifications after late permission grant.
- Apple, RevenueCat, tooling: Retention access, sandbox, product IDs, push and HealthKit device steps, age rating, demo account, URLs, CI, E2E account, Maestro.
- Owner checks: iPhone Keychain launch; real Clerk sign in; revoked session; 30 min airplane return.

## Row 31 (bug hunt)
Done: bugs 1, 2, 11 to 16, 18, 19, 21, 22; fixes 997 to 1012; hunts 850 to 1013.
Open: 3 offline launch waits on Clerk cache. 4 server 401 on accepted token never ends session. 5 link before gate may open unknown screen. 6 analytics buffer overwritten after failed read. 7 failed Keychain delete ignored. 8 memory-only saves lost if Keychain unreadable. 9 onboarding restarts after failed read. 10 held edits lost after conflict. 11 late session restore tried once. 12 malformed 2xx duplicates. 13 custom targets, goal mode, units memory only. 14 macro split (above).
Ask Lume: 402 shows no answer and loses the question; 403 clears it (parked).
Typed numbers: NumberEntryBar Done label hard-coded English; custom food number fields have no length limit; weight and height accept trailing junk.
Exit: 10 contiguous clean hunt rounds, all gates green.

## Spotted, not fixed
Strava and WHOOP error does not say why (backend). Scan card cannot explain over-limit failure. Toast after leaving My Meals or SavedMealsList. 403 on covered ai-consent shows Allow. Queue must store switch before content clears. Export double tap may open two share sheets. Support mailto may open two Mail drafts. Row 23 checks: servings sheet drag, NumberEntryBar refusal, scrim guard, BottomSheet drag; Metro stale bundle; lint with import rules; npx expo export. Duplicates: SavedMealsList and RecipesList share a session wrapper; two useApi hooks (gymSchedule.ts, energy.ts); preferences saving spinner shared across sheets; savePlan and saveFoodPreferences repeat startedIn/left() lines (storeInSession refactor, parked). Notifications plan in UTC when device zone unreadable. Hermes date parsing differs from Node for non-ISO strings. Half-down rounding at some boundaries (1.15 kg shows 1.1): not pinned. Leaving: Send stays off after a reason is sent. Unused key settings.accountDetails.savedOffline (en, es, fr). Without notification permission the day is still marked done. isReadyLog does not check fibre type. session.ts gap: read for new account answered before its writes are stored gets emptied. Support email hard-coded at support.tsx:16. Six test files under src/lib/notifications should move to src/__tests__. leaving.tsx:74 retention summary send path unchecked.

## Parked
Nested react-native-screens dedupe. Energy card no error flag. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. Saved food and streak freezes bypass queue. 49 id::text queries. Always-failing edit retries silently. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa to schedule). Quiet hours sheet carry-over on account switch. Shared date helpers. account.tsx keys guard by session number; align only if a bug shows.

## Decisions (compressed)
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female). Deletion: Clerk first, then rows; Clerk 404 counts as deleted. Delete after account switch compares accounts, not session. AI consent per account. Only src/lib/billing/purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Keyed sessions use key={session}. Same-frame double taps that only repeat a read are not bugs. Same-frame double taps that write twice or show a second toast are bugs; fix locally with per-provider busy sets, no shared hook. Shared hooks and parsers need Isa's OK. Rows say built, not verified. null (not undefined) means idle in delete-account. Prompts max 5 numbered steps (loop limit).

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin. jest --ci, never -u. LUME_TEST_DATABASE_URL on lume_test_local. Timezone Adelaide. Render tests are *.render.test.tsx. Tests never under src/app. Held requests must be answered or Jest waits 15s. Wrap account changes in act. Source-text tests pin exact lines: grep src/__tests__ first (phase14Regression pins delete-account order and failure branch). fast-check not installed: use src/__tests__/helpers/seededPick.ts. APP_SCHEME is empty in render tests: build URLs from it. Press handlers that return promises: call without awaiting. macOS has no timeout: use perl -e 'alarm N; exec @ARGV'. Branch rule: work only on loop/phase4; read .git/HEAD; no git commands in prompts.