# Lume Loop Notes: Phase 4 (round 1025, STOPPED)
Goal met: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push, merge or switch. Owner steps are in OWNER_CHECKS_phase4.md.

## NEXT
Nothing for the loop. Isa's review order is in OWNER_CHECKS_phase4.md (Maestro install and E2E account first, then Apple, RevenueCat and hosted steps).

## State
All rows BUILT (EXACT not yet reached: simulator flows need Maestro). Row 31 BUILT at 1021 (exit met). Row 9 BUILT at 1024. Row 23 BUILT at 1024, owner check pending.
Owner check pending: 20, 23, 26, 27, 32.
Gates at 1021: tsc 0 errors. Jest 478 suites, 4,377 tests pass. Go race 49 ok, 2,036 TestPG ran, 0 skipped.

## Blocked on Isa (do not retry)
- Dropped-write rule: when another account signs in while A's delete, edit or unsave is on the wire, A's write is dropped (queue.ts mayQueue:97, keepWrite). Keep for A, or keep the drop?
- Macro split: deriveTargets.ts and derive.go change together.
- goals.source: Profile save sends 'onboarding' (mutations.ts:790).
- Release: apply 20261201000002 to hosted Supabase (backend first).
- Urgent: scan model shuts 1 Dec 2026. Isa runs one live scan and rotates LUME_TEST_GEMINI_API_KEY.
- Launch: Expo SDK 57; Clerk peers and pin; nested react-native-screens 4.30.1; npm 35 findings.
- Server limits: recipe log, saved foods and edits, saved meal create and log. Schema: fibre nullable.
- Shared helpers (need OK): useSendOnce, number parser, date helpers, account switch hook, list hook, relativeTime vs ago, queue keys, screen parsers.
- Product: custom targets, goal mode, macro split, units persistence, typed 0 macros, pasted -5, 1,234 reads as 1.234, energy card failed read looks empty. Unsaved food delete during an in-flight save after a direct switch: queue for A or drop?
- Copy (es and fr off limits): consent, win back, leaving and usage sentence, paywall terms, retention, legal, FAQ, Summary gym error, withdrawal notice, syncTimeUnknown.
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT; onboarding answers cleared on sign in; pins expo 56.0.24, expo-router 56.2.22; unsent food names in Keychain after sign out; same-day notifications after late permission grant.
- Apple, RevenueCat, tooling: Retention access, sandbox, product IDs, push and HealthKit device steps, age rating, demo account, URLs, CI, E2E account (must be a Clerk development +clerk_test address), Maestro install.
- Row 23 flows: delete_account.yaml needs a throwaway account (run last). new_user_first_meal and paywall_storekit need accounts that never finished onboarding.
- Placeholder you@example.com in signup.tsx is not translated (copy change for Isa).

## Spotted, not fixed
Strava and WHOOP error gives no reason. Scan card cannot explain over-limit. Toast after leaving My Meals. 403 on covered ai-consent shows Allow. Export and support mailto double tap may open two drafts. Row 23 checks: servings sheet drag, NumberEntryBar refusal, scrim guard, BottomSheet drag; Metro stale bundle; lint import rules; expo export. Duplicates: SavedMealsList and RecipesList session wrapper; two useApi hooks (gymSchedule, energy). Notifications plan UTC when zone unreadable. Hermes vs Node date parsing. Half-down rounding (1.15 kg shows 1.1). Unused key settings.accountDetails.savedOffline. Six notification tests under src/lib/notifications should move to src/__tests__. Support email hard-coded support.tsx:16. swapSavedId copies whole savedFoods list when nothing matches. Row 23 soak header says E2E_PASSWORD unused, but flows type it as the email code; pick one wording once the +clerk_test address is set.

## Parked
Row 23 simulator runs (Maestro install needed), selector fixes and screenshots to /tmp. Optional leaving (row 9) Maestro flow. Nested RN-screens dedupe. Energy card no error flag. Scan pipeline hunt (trackScanStart, mutations.ts:161). GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. Saved food and streak freezes bypass queue. 49 id::text queries. Always-failing edit retries silently. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa). Quiet hours carry-over on account switch. Shared date helpers. account.tsx keys guard by session number. useSendOnce (about a dozen local guards) needs Isa's OK. savePlan and saveFoodPreferences startedIn/left. session.ts: new-account answers read before writes stored gets emptied.

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female). Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Keyed sessions use key={session}. Same-frame double taps are fixed locally with refs when they write twice or show a second toast. Shared hooks need Isa's OK. Loop stopped at round 1025 because the goal is met.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin. jest --ci, never -u. LUME_TEST_DATABASE_URL on lume_test_local. Timezone Adelaide. Never port 8081.