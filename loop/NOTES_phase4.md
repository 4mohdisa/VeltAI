# Lume Loop Notes: Phase 4 (round 1021)
Goal: all rows BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push, merge or switch. Owner steps go to OWNER_CHECKS_phase4.md.

## NEXT
1021: full checkpoint (tsc, full Jest --ci, Go race). If green, exit streak is 10 of 10 (1010 to 1015, 1017 to 1020), so mark row 31 BUILT, unless Isa rules otherwise on the dropped-write question.
Then: scan pipeline hunt (trackScanStart and pollers, mutations.ts:161). Hold a scan poll as A, switch directly to B, answer late. B gets no toast and no store change.
Later: swapSavedId copies whole savedFoods list when nothing matches.
Energy.ts useApi: checked 3 times (1010, 1014, 1019). Dropped from targets.

## State
BUILT 37 of 39. Owner check pending: 20, 26, 27, 32. PARTIAL: 9, 23, 31.
Gates at 1016: tsc 0 errors. Full Jest 477 suites, 4,373 tests pass. Go race 49 ok (1012).
Exit streak: 10 of 10 counting 1020, pending checkpoint 1021. Checkpoints (1006, 1016) do not count.

## Limits
Prompts: max 5 numbered steps (loop limit), up to 3 screens of one kind. One follow-up per flagged task, then park. No git in prompts. Simulator and Maestro only in rows 23 and 31 (Maestro not installed). Never port 8081.

## Blocked on Isa (do not retry)
- Dropped-write rule: when another account signs in directly while A's delete, edit or unsave is on the wire and then fails with a retryable error, A's write is dropped (queue.ts mayQueue:97, documented at 211). Keep it for A and send on A's next sign in, or keep the drop?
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
- Apple, RevenueCat, tooling: Retention access, sandbox, product IDs, push and HealthKit device steps, age rating, demo account, URLs, CI, E2E account, Maestro.
- Owner checks: iPhone Keychain launch; real Clerk sign in; revoked session; 30 min airplane return.

## Row 31 (bug hunt)
Open: 3 offline launch waits on Clerk cache. 4 server 401 on accepted token never ends session. 5 link before gate may open unknown screen. 6 analytics buffer overwritten after failed read. 7 failed Keychain delete ignored. 8 memory-only saves lost if Keychain unreadable. 9 onboarding restarts after failed read. 12 malformed 2xx duplicates. 13 custom targets, goal mode, units memory only. 14 macro split.
Ask Lume: 402 no answer and loses question; 403 clears it (parked).
Typed numbers: NumberEntryBar Done label hard-coded; custom food fields no length limit; weight and height accept trailing junk.
Exit: 10 contiguous clean hunt rounds, all gates green.

## Fixed in hunt (with render or data tests)
Same-frame double taps: account.tsx, preferences.tsx, feedback.tsx, FeatureRatingForm, FeatureFeedbackChip, integrations.tsx (per-provider Set ref). Delete-account spinner stuck after account switch (1008, null means idle). gymSchedule revalidate late answer (1015). editFoodItemSessionSwitch (1013). applyFreeze and unsaveFood after direct switch: no write to B (1017). sendHeldEdits 409 after direct switch: no toast, no B change (1018). deleteFoodItem after direct switch: 200, 404 and 503 checked, no B change (1020). Held edits lost after conflict (10) fixed by the same guard.

## Spotted, not fixed
Strava and WHOOP error gives no reason. Scan card cannot explain over-limit. Toast after leaving My Meals. 403 on covered ai-consent shows Allow. Export and support mailto double tap may open two drafts (row 23). Row 23 checks: servings sheet drag, NumberEntryBar refusal, scrim guard, BottomSheet drag; Metro stale bundle; lint import rules; expo export. Duplicates: SavedMealsList and RecipesList session wrapper; two useApi hooks (gymSchedule). Notifications plan UTC when zone unreadable. Hermes vs Node date parsing. Half-down rounding (1.15 kg shows 1.1). Leaving: Send stays off after reason sent. Unused key settings.accountDetails.savedOffline. Six notification tests under src/lib/notifications should move to src/__tests__. leaving.tsx:74 retention send unchecked. Support email hard-coded support.tsx:16. swapSavedId copies whole savedFoods list when nothing matches. Unsaved food delete during in-flight save after direct switch (open for Isa).

## Parked
Nested RN-screens dedupe. Energy card no error flag. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. Saved food and streak freezes bypass queue. 49 id::text queries. Always-failing edit retries silently. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa). Quiet hours carry-over on account switch. Shared date helpers. account.tsx keys guard by session number. useSendOnce (about a dozen local guards) needs Isa's OK. savePlan and saveFoodPreferences startedIn/left. session.ts: read for new account answered before writes stored gets emptied.

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female). Deletion: Clerk first, then rows; Clerk 404 counts as deleted. Delete after switch compares accounts. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Keyed sessions use key={session}. Same-frame double taps are bugs only if they write twice or show a second toast or sheet; fix locally. Shared hooks need Isa's OK. Rows say built, not verified. null means idle in delete-account. Integrations Connect fixed locally, not with useSendOnce. energy.ts dropped from targets (checked 3 times). Round 1020 counted clean; dropped-write rule kept as designed, parked for Isa.

## Gotchas
Node 22 at ~/.nvm/versions/node/v22.23.5/bin. jest --ci, never -u. LUME_TEST_DATABASE_URL on lume_test_local. Timezone Adelaide. Render tests are *.render.test.tsx. Tests never under src/app. Answer held requests or Jest waits 15s. Wrap account changes in act. phase14Regression pins delete-account; grep src/__tests__ first. fast-check not installed: use helpers/seededPick.ts. APP_SCHEME empty in render tests. Call promise press handlers without awaiting. No timeout on macOS: perl -e 'alarm N; exec @ARGV'. Read .git/HEAD; no git commands. Loop rejects prompts over 5 numbered steps.