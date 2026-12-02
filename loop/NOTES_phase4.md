# Lume Loop Notes: Phase 4 (round 1024)
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push, merge or switch. Owner steps go to OWNER_CHECKS_phase4.md.

## NEXT
1024: Row 9 closing check (leaving.tsx:74 retention send result; Send stays off after reason sent). One round, then close row 9 BUILT or park the leftover.
Then: energy card failed read flag (Parked). Scan pipeline hunt parked (trackScanStart, mutations.ts:161).

## State
BUILT 39 of 40 (row 23 BUILT at 1024, owner check pending: Maestro install and flow runs). Row 31 BUILT at 1021 (exit met). Owner check pending: 20, 23, 26, 27, 32. PARTIAL: 9.
Row 23: ten flows and two subflows in .maestro/. Guard test covers all 15 flows. Maestro not installed. Steps 2 to 4 parked until install.
Gates at 1021: tsc 0 errors. Full Jest 478 suites, 4,377 tests pass. Go race 49 ok, 2,036 TestPG ran, 0 skipped.

## Limits
Prompts: max 5 numbered steps, up to 3 screens of one kind. One follow-up per flagged task, then park. No git in prompts. Simulator and Maestro only in rows 23 and the soak. Never port 8081.

## Blocked on Isa (do not retry)
- Dropped-write rule: when another account signs in directly while A's delete, edit or unsave is on the wire and fails with a retryable error, A's write is dropped (queue.ts mayQueue:97, keepWrite). Keep for A and send on A's next sign in, or keep the drop?
- Macro split: deriveTargets.ts and derive.go change together.
- goals.source: Profile save sends 'onboarding' (mutations.ts:790).
- Release: apply 20261201000002 to hosted Supabase (backend first).
- Urgent: scan model shuts 1 Dec 2026. Isa runs one live scan, rotates LUME_TEST_GEMINI_API_KEY.
- Launch: Expo SDK 57; Clerk peers and pin; nested react-native-screens 4.30.1; npm 35 findings.
- Server limits: recipe log, saved foods and edits, saved meal create and log. Schema: fibre nullable.
- Shared helpers (need OK): useSendOnce, number parser, date helpers, account switch hook, list hook, relativeTime vs ago, queue keys, screen parsers.
- Product: custom targets, goal mode, macro split, units persistence, typed 0 macros, pasted -5, 1,234 reads as 1.234, energy card failed read looks empty. Unsaved food delete during an in-flight save after a direct switch: queue for A or drop?
- Copy (es and fr off limits): consent, win back, leaving, paywall terms, retention, legal, FAQ, Summary gym error, withdrawal notice, syncTimeUnknown.
- Confirm: scan body 24 MB; app light only; Row 28 BUILT vs DIFFERENT; onboarding answers cleared on sign in; pins expo 56.0.24, expo-router 56.2.22; unsent food names in Keychain after sign out; same-day notifications after late permission grant.
- Apple, RevenueCat, tooling: Retention access, sandbox, product IDs, push and HealthKit device steps, age rating, demo account, URLs, CI, E2E account (must be a Clerk development +clerk_test address), Maestro install.
- Owner checks: iPhone Keychain launch; real Clerk sign in; revoked session; 30 min airplane return.
- Row 23 flows: delete_account.yaml needs a throwaway account, run last. new_user_first_meal and paywall_storekit need accounts that never finished onboarding.
- Placeholder you@example.com in signup.tsx is not translated (es and fr see English). Copy change for Isa.

## Spotted, not fixed
Strava and WHOOP error gives no reason. Scan card cannot explain over-limit. Toast after leaving My Meals. 403 on covered ai-consent shows Allow. Export and support mailto double tap may open two drafts. Row 23 checks: servings sheet drag, NumberEntryBar refusal, scrim guard, BottomSheet drag; Metro stale bundle; lint import rules; expo export. Duplicates: SavedMealsList and RecipesList session wrapper; two useApi hooks (gymSchedule, energy). Notifications plan UTC when zone unreadable. Hermes vs Node date parsing. Half-down rounding (1.15 kg shows 1.1). Unused key settings.accountDetails.savedOffline. Six notification tests under src/lib/notifications should move to src/__tests__. Support email hard-coded support.tsx:16. swapSavedId copies whole savedFoods list when nothing matches. Row 23 soak header says E2E_PASSWORD unused, but the flows type it as the email code; pick one wording once the +clerk_test address is set.

## Parked
Row 23 steps 2 to 4 (run flows on simulator, fix selectors, screenshots to /tmp) until Maestro is installed. Nested RN-screens dedupe. Energy card no error flag. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. Saved food and streak freezes bypass queue. 49 id::text queries. Always-failing edit retries silently. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa). Quiet hours carry-over on account switch. Shared date helpers. account.tsx keys guard by session number. useSendOnce (about a dozen local guards) needs Isa's OK. savePlan and saveFoodPreferences startedIn/left. session.ts: read for new account answered before writes stored gets emptied. Scan pipeline hunt (trackScanStart, mutations.ts:161).

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female). Deletion: Clerk first, then rows; Clerk 404 counts as deleted. Delete after switch compares accounts. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Keyed sessions use key={session}. Same-frame double taps are bugs only if they write twice or show a second toast or sheet; fix locally. Shared hooks need Isa's OK. null means idle in delete-account. energy.ts dropped from targets (checked 3 times). Row 23 BUILT with owner check pending (Maestro install), per brief item 23.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin. jest --ci, never -u. LUME_TEST_DATABASE_URL on lume_test_local. Timezone Adelaide. Render tests are *.render.test.tsx. Tests never under src/app. Answer held requests or Jest waits 15s. Wrap account changes in act. phase14Regression pins delete-account; grep src/__tests__ first. fast-check not installed: use helpers/seededPick.ts. Call promise press handlers without awaiting. No timeout on macOS: perl -e 'alarm N; exec @ARGV'. Read .git/HEAD; no git commands. Loop rejects prompts over 5 numbered steps.