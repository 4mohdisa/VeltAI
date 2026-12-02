# Lume Loop Notes: Phase 4 (round 999)
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push, merge or switch. Owner steps go to OWNER_CHECKS_phase4.md.

## NEXT
999 (retry): feedback.tsx same-frame double tap on Send (one screen only).
1000: support.tsx same check.
1001: grep hooks.ts for API reads outside storeInSession or readInSession.

## State
BUILT 37 of 39. Owner check pending: 20, 26, 27, 32. PARTIAL: 9, 23, 31.
Gates at 998: tsc 0 errors. Last full Jest 992: 467 suites, 4,344 tests. Go race 49 ok.
Exit streak: 0 of 10. Round 998 found a bug (preferences Save double tap, fixed with a sending ref).

## Limits
Loop rejects prompts with more than 5 numbered steps or more than one screen. Use 5 steps and one screen per prompt. One follow-up per flagged task, then park. No git in prompts. Simulator and Maestro only in rows 23 and 31. Maestro not installed.

## Blocked on Isa (do not retry)
- Macro split: deriveTargets.ts and derive.go change together (test.failing in unitsMacros.properties.test.ts).
- goals.source: Profile plan save sends 'onboarding' (mutations.ts:790); PUT /api/goals stores any text.
- Release: apply 20261201000002 to hosted Supabase (backend first).
- Urgent: scan model shuts 1 Dec 2026. Isa runs one live scan and rotates LUME_TEST_GEMINI_API_KEY.
- Launch: Expo SDK 57; Clerk peers and pin; nested react-native-screens 4.30.1.
- npm: 35 findings, safe fix decision.
- Server limits: recipe log, saved foods and edits, saved meal create and log.
- Schema: empty fibre saves 0 g until food log fibre is nullable.
- Shared helpers (need OK): useSendOnce (four local copies: goals, delete account, account, preferences; feedback is the fifth), number parser, date helpers, account switch hook, list hook, relativeTime vs ago, queue keys, screen parsers export.
- Product: custom targets, goal mode, macro split, units persistence, typed 0 macros, template PATCH, blank macros, pasted -5, 1,234 reads as 1.234, 70abc reads as 70.
- Copy (es and fr off limits): consent, win back, leaving, paywall terms, retention, legal and FAQ, Summary gym error, withdrawal notice, profile.integrations.syncTimeUnknown.
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT; onboarding answers cleared on sign in; pins expo 56.0.24, expo-router 56.2.22; unsent food names in Keychain after sign out; same-day notifications after late permission grant.
- Apple, RevenueCat, tooling: Retention access, sandbox, product IDs, push and HealthKit device steps, age rating, demo account, URLs, CI, E2E account, Maestro.
- Owner checks: iPhone Keychain launch; real Clerk sign in; revoked session; 30 min airplane return.
- Integrations 'verified' wording: rows say built, Isa verifies. Do not retry.

## Row 31
Done: bugs 1, 2, 11, 12, 13, 14, 15, 16, 18, 19, 21, 22; hunts 850 to 998; fixes to 998.
Open bugs: 3 offline launch waits Clerk cache. 4 server 401 on accepted token never ends session. 5 link before gate may open unknown screen. 6 analytics buffer overwritten after failed read. 7 failed Keychain delete ignored. 8 memory-only saves lost if Keychain unreadable. 9 onboarding restarts after failed read. 10 held edits lost after conflict. 11 late session restore tried once. 12 malformed 2xx duplicates. 13 custom targets, goal mode, units memory only. 14 macro split (above).
Ask Lume: 402 shows no answer and loses the question; 403 clears it (parked).
Typed numbers: NumberEntryBar Done label hard-coded English; custom food number fields have no length limit; weight and height accept trailing junk.
Exit: 10 contiguous clean hunt rounds, all gates green.
Clean hunts (non-contiguous): 952, 953, 954, 957, 967, 969, 970, 983, 984, 987, 990, 993, 995, 996.

## Spotted, not fixed
Same-frame double tap on Connect opens two sign-in pages (needs useSendOnce). Strava and WHOOP error return does not say why (backend). Scan card cannot explain over-limit failure. Toast after leaving My Meals or SavedMealsList. 403 on covered ai-consent shows Allow. Queue must store switch before content clears. Same-frame double tap on Export may open two share sheets (check in row 23). Row 23 checks: servings sheet drag, NumberEntryBar refusal, scrim guard, BottomSheet drag; Metro may serve a stale bundle; lint with import rules; npx expo export. Duplicates: SavedMealsList and RecipesList share a session wrapper. Preferences saving spinner shared across sheets. Notifications plan in UTC when device zone unreadable. Hermes date parsing differs from Node for non-ISO strings. Half-down rounding at some boundaries (1.15 kg shows 1.1): floating point, not pinned. Leaving: Send stays off after a reason is sent. Unused key settings.accountDetails.savedOffline (en, es, fr). Without notification permission the day is still marked done. isReadyLog does not check fibre type. Delete account screen not keyed by session. A preference save that reached the server before a switch stays there for the old account. session.ts gap: a read for a new account answered in the few ms before its writes are stored gets emptied.

## Parked
Nested react-native-screens dedupe. Today energy card no error. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. Saved food and streak freezes bypass queue. 49 id::text queries. Always-failing edit retries silently. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa to schedule). Quiet hours sheet carry-over on account switch. Shared date helpers (daily.ts dayKey to wallClock; one UTC addDays module). account.tsx keys its guard by session number while preferences uses a plain ref; align only if a bug shows.

## Decisions (compressed)
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female). Deletion: Clerk first, then rows; Clerk 404 counts as deleted. Delete after account switch: compare accounts, not session. AI consent per account. Only src/lib/billing/purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Keyed sessions use key={session}. Same-frame double taps that only repeat a read are not bugs. Same-frame double taps that show a second toast or write twice are bugs. Failed reschedule retries quietly on next foreground. Shared hooks and parsers need Isa's OK. Rows say built, not verified. Round 998: send-once guard uses a true/false ref (screens rebuilt by key={session} get a fresh ref). Loop limit: 5 numbered steps, one screen per prompt.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin. jest --ci, never -u. LUME_TEST_DATABASE_URL on lume_test_local. Timezone Adelaide. Render tests are *.render.test.tsx. Held requests must be answered or Jest waits 15s. Wrap account changes in act. Tests never under src/app. Source-text tests pin exact lines: grep src/__tests__ first. fast-check not installed: use src/__tests__/helpers/seededPick.ts. With the React Compiler, key={session} can break the profileEmptyStates mock: use the in-render reset (askedAs pattern). macOS has no timeout: use perl -e 'alarm N; exec @ARGV'. APP_SCHEME is an empty string in render tests: build URLs from it. Press handlers that return promises: call without awaiting or Jest hangs.