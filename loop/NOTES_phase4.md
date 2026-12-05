# Lume Loop Notes: Phase 4 (round 1455)
Goal: every row BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never run git (read .git/HEAD). Owner steps: OWNER_CHECKS_phase4.md.
Rules: English only (es, fr untouched). Never action ask. Never prettier --write. Never jest -u. One follow-up per flagged task, then park. Prompts end DONE, CHECKED, BLOCKED, NEXT. Prompts max 5 numbered steps. Up to 3 screens or one component group. Every prompt must say: work only on loop/phase4.

## Status (PHASE4_ROWS.md is the source of truth)
33 rows. 30 BUILT. Row 23 PARTIAL (simulator flow). Row 31 PARTIAL (soak). Row 32 PARTIAL (launch fixed, rest of LAUNCH_ERRORS open). Row 33 PARTIAL (screen pack). None EXACT (Maestro not installed). Owner checks pending: 20, 23, 26, 27, 32.

## Launch crash (Row 32): FIXED 1454
react-native-screens now one copy, 4.26.2 (matches Expo SDK pin). Lock file edited by hand, no packages added. Pods updated (pod update --no-repo-update). App reaches Sign in on iPhone 17 Pro, iOS 26.5. Screenshot: /tmp/lume_screen_pack/launch.png.

## Row 33 (screen pack)
Plan: SCREEN_PACK_PLAN.md (63 screens, 13 groups, order fixed). Captures in /tmp/lume_screen_pack/. Index: /tmp/lume_screen_pack/INDEX.txt.
Group 1: not captured. Group 2 (Goal, Activity, Training days): not captured.
Time box ends at round 1457. Groups not done by then are parked.
Then PDF (about 6 per page, under 8 MB) and CHATGPT_PROMPT.md.

## Row 31
Clean rounds in a row: 0 of 10. Reset 1443 (bug fixed). Refactor, housekeeping, verification and checkpoint rounds do not count.

## Loop queue
1455: Row 33 group 1 (max 3 screens).
1456: Row 33 group 2.
1457: checkpoint (tsc, full Jest, Go -race, ESLint).
Then remaining Row 33 groups within time box, PDF, then Row 31 soak.

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec 2026. Run one live scan, rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro. Set a +clerk_test E2E_EMAIL.
3. Apple, RevenueCat and hosted steps: OWNER_CHECKS_phase4.md.
4. Hosted migrations: run the check query in OWNER_CHECKS_phase4.md section 6 first.
5. Deploy backend (saved-food PUT, limits, bounds, field messages, template retry) before ship.
6. Pick an option for double tap log (see Blocked).
7. Es and fr text for labelScan.amountNotNumber, amountNegative, servingSizeNeeded, gymSession.padWeightUnit.
8. Approve or refuse a backend clamp for food search values.
9. Confirm refusal of negative or unreadable macros, and blank or zero serving size.
10. Allow move of seedOf, unitOf and saved unit logic into a pure module.
11. Rename rule: after timeout and rename, keep first name or update it?
12. Should 0 reps be refused on gym set pads?
13. Write the 43 optional platform packages into package-lock.json? (missing before; plain npm install would add them)

## Blocked on Isa (do not retry)
gymSession.unitKg says kg. Comma in whole-number mode. Muscle volume unit label. Bodyweight reps in volume. Weight with no unit. Gym leave alert status read. Delete workout control at launch. Lb label gym value box. Idempotency-Key on saved food, gym template, recipe create. Quick add stay-open. New recipe destination. Hosted unit migrations. Server bound for recipe and saved-meal logs. es and fr for labelScan strings and padWeightUnit. Refusal of negative or unreadable figures. Blank macro as 0 g; parser reads '1,000' as 1. Double tap log on recipes and saved meals. addExerciseToTemplate unqueued POST (no app caller). Server clamp for Open Food Facts and USDA search. Non-ASCII digits typed into a pad dropped silently. Rename after timeout.

## Not fixed (spotted)
Metro: require cycle between src/lib/data/hooks.ts and src/lib/data/mutations.ts. On launch, app jumps to Sign in with 7 of 11 onboarding dots filled (saved simulator answers). gymSession.padWeight unused (keep: es/fr parity). gymSession.unitKg not read by session.tsx. Weight caption shows raw codes kg and lb. customFoodValues.ts name misleading. Plan uses UTC when zone unreadable. Many files fail prettier --check. Recents on recipe screen only cover selected day. Mixed-unit muscle totals wrong until rebuilt. 82 suites print console output. Saved-food delete worklets warning. createTemplate has no idempotency key. Saved-food serving_size has no server bound. Food search passes Open Food Facts and USDA values unclamped. Non-number value still shows 'too large'. round1 copied in label scan, onboarding measurements, Food tab. Three overlapping parser property files. addExerciseToTemplate can add twice after failure. Routes / and /(tabs) both point at home. Notifications and test tools have no screen of their own (test tools stay out of the pack).

## Parked
Parser property file merge. Rename customFoodValues.ts. Slim numberEntryBarProperties.render.test.tsx. round1 helper. Remove gymSession.padWeight and unitKg once es and fr may be edited. Move seedOf and unitOf to a pure module (needs permission). Gym leave alert Save during finish check. Detail sheet active flag. Row 23 simulator runs. Scan pipeline hunt. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. 49 id::text queries. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa). es and fr text. null quiet hours. 0 kcal rule. formatGrams. 403 source. restore and useExportShare busy guard. Entry limit test names easy to confuse. Freeze fails offline (by design). After a freeze, local lastGymDate may stay yesterday offline. Shared expo-router mock lacks useNavigation. useCreateOnce misses rename between timeout and retry. addExerciseToTemplate can add twice after failure.

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female). Deletion: Clerk first, then rows; Clerk 404 = deleted. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Check queueSession() === session before toast or navigation after a write. Whole-number mode reads a comma as thousands separator. Tests importing React Native must be *.render.test.tsx. Tests go in src/__tests__. Jev advisory only. Unsent saves kept after expired session. Repeated report on one task: park and move on. kgPerLb in gym/schedule.go kept on purpose. Saved-food create queued though backend ignores Idempotency-Key. No Idempotency-Key header without Isa's approval. fast-check not installed; use src/__tests__/helpers/seededPick.ts. Label scan and custom food refuse negative and unreadable figures and blank or zero serving size (Isa to confirm). Refactor, verification, housekeeping and checkpoint rounds do not count toward Row 31. Row 33 before parser merge (Isa's order). 1453: react-native-screens dedupe approved (local, same Expo SDK, no new packages). 1454: lock file edited by hand, pods updated; npm dedupe rejected (added 52 packages). 1455: group 1 before group 2 (plan order). Jev 'stop' not followed: stopping blocks Rows 32 and 33. Prompts kept to 5 steps.

Gotchas: Node 22 at ~/.nvm/versions/node/v22.23.5/bin. Jest --ci inside perl alarm, never -u, TZ Australia/Adelaide. Read branch from .git/HEAD; never run git. Do not run prettier --write. Go DB: postgres://localhost:5432/lume_test_local?sslmode=disable, use -count=1. Source-grep tests break on refactors. Prove each fix: remove it, see the test fail, restore, compare SHA-256. jest.mock factories reference only mock* variables. A new backend route must be added to tests/authz_routes_test.go. Screenshots never committed. Leave the .bak files in /tmp alone. zsh does not word-split $VARS; use bash -c for file lists. Run the app with EXPO_PUBLIC_API_URL=http://localhost:8080 (no root .env). simctl openurl lume://onboarding/... reaches onboarding steps for captures.