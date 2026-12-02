# Lume Loop Notes: Phase 4 (round 992)
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push, merge or switch. Owner steps go to OWNER_CHECKS_phase4.md.

## NEXT
992: checkpoint. Full tsc and full app Jest, no file changes.
993: savePlan test: a switch during the body-metrics read sends no save (src/lib/data/mutations.ts:777).

## State
BUILT 37 of 39 (row 32 BUILT, owner check pending). Owner check pending: 20, 26, 27, 32. PARTIAL: 9, 23, 31.
Gates at 989: tsc 0. Last full Jest 979 (464 suites, 4,308 tests). Go race 49 ok.
Exit streak: 0 of 10 contiguous. 989 fixed a bug, so the streak restarts. Clean hunts (non-contiguous): 952, 953, 954, 957, 967, 969, 970, 983, 984, 987, 990.

## Limits
Max 5 numbered steps per prompt. Max 3 screens of one kind. One follow-up per flagged task, then park. No git in prompts. Simulator and Maestro in row 31 (soak) and row 23 only. Maestro not installed; install in row 23.

## Blocked on Isa (do not retry)
- Macro split: deriveTargets.ts and derive.go change together. Pinned by test.failing in unitsMacros.properties.test.ts.
- goals.source meaning: Profile plan save sends 'onboarding' (mutations.ts:790); PUT /api/goals stores any text.
- Release: apply 20261201000002 to hosted Supabase (backend first).
- Urgent: scan model shuts 1 Dec 2026. Isa runs one live scan, rotates LUME_TEST_GEMINI_API_KEY.
- Launch: Expo SDK 57; Clerk peers; Clerk pin; nested react-native-screens 4.30.1.
- npm: 35 findings. Safe fix decision.
- Server limits: recipe log, saved foods and edits, saved meal create and log.
- Schema: empty fibre saves 0 g until food log fibre is nullable.
- Shared helpers (need OK): useSendOnce (six files); number parser; date helpers; account switch hook; list hook; relativeTime vs ago; queue keys; screen parsers export.
- Product: custom targets, goal mode, macro split, units persistence; typed 0 macros; template PATCH; blank macros; pasted -5; 1,234 reads as 1.234; 70abc reads as 70.
- Copy (es and fr off limits): consent, win back, leaving, paywall terms, retention, legal and FAQ, Summary gym error, withdrawal notice, profile.integrations.syncTimeUnknown.
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT; onboarding answers cleared on sign in; pins expo 56.0.24, expo-router 56.2.22; unsent food names in Keychain after sign out; same-day notifications after late permission grant.
- Apple, RevenueCat, tooling: Retention access, sandbox, product IDs, push and HealthKit device steps, age rating, demo account, URLs, CI, E2E account, Maestro.
- Owner checks: iPhone Keychain launch; real Clerk sign in, revoked session, 30 min airplane return.
- Integrations report 'verified' wording (automatic flag, twice in a row): rows say built; Isa verifies. Do not retry.

## Row 31
Done: bugs 1, 2, 11, 12, 13, 14, 15, 16, 18, 19, 21, 22; hunts 850 to 990; fixes and reviews to 990.
Open bugs: 3 offline launch waits Clerk cache. 4 server 401 on accepted token never ends session. 5 link before gate may open unknown screen. 6 analytics buffer overwritten after failed read. 7 failed Keychain delete ignored. 8 memory-only saves lost if Keychain unreadable. 9 onboarding restarts after failed read. 10 held edits lost after conflict. 11 late session restore tried once. 12 malformed 2xx duplicates. 13 custom targets, goal mode, units memory only. 14 macro split (above).
Ask Lume: 402 shows no answer and loses the question; 403 clears it (parked).
Typed numbers: NumberEntryBar Done label hard-coded English; custom food number fields no length limit; weight and height accept trailing junk.
Exit: 10 contiguous clean hunt rounds, all gates green.

## Spotted, not fixed
Same-frame double tap on Connect opens two sign in pages (needs useSendOnce). Strava and WHOOP error return does not say why (backend). Scan card cannot explain over-limit failure (design). Toast after leaving My Meals or SavedMealsList. 403 on covered ai-consent shows Allow. Queue must store switch before content clears. Save on account details has no double tap guard. Same-frame double tap on Export may open two share sheets (check row 23). Row 23 checks: servings sheet drag, NumberEntryBar refusal, scrim guard, BottomSheet drag; Metro may serve stale bundle; lint with import rules; npx expo export. Duplicates: SavedMealsList and RecipesList share session wrapper. Preferences saving spinner shared across sheets. Notifications plan in UTC when device zone unreadable. Hermes date parsing differs from Node for non-ISO strings. Rounding a stored double that is not exact is half-down at some boundaries (1.15 kg shows 1.1): floating point, not pinned. Leaving: once a reason is sent, chips change but Send stays off (looks intentional). Unused key settings.accountDetails.savedOffline (en, es, fr together). Without notification permission the day is still marked done (see Decisions). isReadyLog does not check fibre type. Delete account: screen not keyed by session; Delete button could keep spinning if still mounted after a skipped switch (unlikely, routing removes it first).

## Parked
Nested react-native-screens dedupe. Today energy card no error; GET /api/food/logs timeout in full runs; 342 console.error, 115 console.warn; ARCHITECTURE.md out of date; saved food and streak freezes bypass queue; 49 id::text queries; always-failing edit retries silently; unset LUME_TEST_DATABASE_URL skips TestPG silently; react-test-renderer deprecation (Isa to schedule); quiet hours sheet carry-over on account switch; shared date helpers (daily.ts dayKey to wallClock; one UTC addDays module).

## Decisions (compressed)
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female). Deletion: Clerk first, then rows; Clerk 404 counts as deleted. Delete after account switch: compare accounts, not session (989). AI consent per account. Only src/lib/billing/purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Keyed sessions key={session}. Same-frame double taps that only repeat a request are not bugs. Failed reschedule retries quietly on next foreground. Shared hooks and parsers need Isa's OK. Rows say built, not verified; Isa verifies. Prompts capped at 5 numbered steps. Round 992: checkpoint chosen over Jev's savePlan pick because the loop requires a full tsc and Jest run this round.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin. jest --ci, never -u. LUME_TEST_DATABASE_URL on lume_test_local. Timezone Adelaide. Render tests are *.render.test.tsx. Held requests must be answered or Jest waits 15s. Wrap account changes in act. Tests never under src/app. Source-text tests pin exact lines: grep src/__tests__ first. fast-check not installed: use src/__tests__/helpers/seededPick.ts. With the React Compiler, key={session} can break profileEmptyStates mock: use in-render reset (askedAs pattern). macOS has no timeout: use perl -e 'alarm N; exec @ARGV'. APP_SCHEME is an empty string in render tests: build URLs from it. Press handlers that return promises: call without awaiting or Jest hangs.