# Lume Loop Notes: Phase 4 (round 1459)
Goal: every row BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never run git (read .git/HEAD). Owner steps: OWNER_CHECKS_phase4.md.
Rules: English only (es, fr untouched). Never action ask. Never prettier --write. Never jest -u. One follow-up per flagged task, then park. Prompts end DONE, CHECKED, BLOCKED, NEXT. Max 5 numbered steps per prompt. Up to 3 screens per prompt. Every prompt must say: work only on loop/phase4.

## Status (PHASE4_ROWS.md is the source of truth)
33 rows. 31 BUILT. Row 23 PARTIAL (simulator flow). Row 31 PARTIAL (soak). Row 32 PARTIAL (launch fixed, rest of LAUNCH_ERRORS open). None EXACT (Maestro not installed). Owner checks pending: 20, 23, 26, 27, 32.

## Row 32 (current)
Launch crash fixed 1454. App reaches Sign in on iPhone 17 Pro, iOS 26.5. Round 1459: next group of up to 8 LAUNCH_ERRORS items (tsc, eslint import rules, expo-doctor, runtime).

## Row 33 (screen pack, BUILT as partial)
Time box ended 1457. 6 of 63 planned screens plus launch.png. PDF: /tmp/lume_screen_pack/Lume_screen_pack.pdf. Prompt: CHATGPT_PROMPT.md. Plan: SCREEN_PACK_PLAN.md. Index: INDEX.txt.
Parked: groups 3 to 13 and rest of group 2. Row text names wrong file names (SCREEN_PACK.md, SCREEN_PACK.pdf). Pillow not installed (temporary install needed). launch.png not in INDEX.txt.

## Row 31
Clean rounds in a row: 0 of 10. Reset 1443. Refactor, housekeeping, verification and checkpoint rounds do not count. Row 31 soak resumes after Row 32.

## Loop queue
Row 32 next group, then Row 31 soak.

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec 2026. Run one live scan, rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro. Set a +clerk_test E2E_EMAIL.
3. Apple, RevenueCat and hosted steps: OWNER_CHECKS_phase4.md.
4. Hosted migrations: run the check query in OWNER_CHECKS_phase4.md section 6 first.
5. Deploy backend before ship.
6. Pick an option for double tap log (see Blocked).
7. Es and fr text for labelScan strings, gymSession.padWeightUnit.
8. Approve or refuse a backend clamp for food search values.
9. Confirm refusal of negative or unreadable macros, and blank or zero serving size.
10. Allow move of seedOf, unitOf and saved unit logic into a pure module.
11. Rename rule after timeout: keep first name or update it?
12. Should 0 reps be refused on gym set pads?
13. Write the 43 optional platform packages into package-lock.json?
14. Row 33: keep the earlier notes history (removed in 1458)? Ranked ChatGPT fixes come back as rows.

## Blocked on Isa (do not retry)
gymSession.unitKg says kg. Comma in whole-number mode. Muscle volume unit label. Bodyweight reps in volume. Weight with no unit. Gym leave alert status read. Delete workout control at launch. Lb label gym value box. Idempotency-Key on saved food, gym template, recipe create. Quick add stay-open. New recipe destination. Hosted unit migrations. Server bound for recipe and saved-meal logs. es and fr for labelScan strings and padWeightUnit. Refusal of negative or unreadable figures. Blank macro as 0 g; parser reads '1,000' as 1. Double tap log on recipes and saved meals. addExerciseToTemplate unqueued POST (no app caller). Server clamp for Open Food Facts and USDA search. Non-ASCII digits typed into a pad dropped silently. Rename after timeout.

## Not fixed (spotted)
Require cycle hooks.ts <-> mutations.ts (debugger bar on every capture, covers Training days Continue). Launch shows 'Your session ended' toast in local dev auth (401). Sign in progress dots show 7 of 11 from saved answers. gymSession.padWeight unused (keep: es/fr parity). gymSession.unitKg not read by session.tsx. Weight caption shows raw codes kg and lb. customFoodValues.ts name misleading. Plan uses UTC when zone unreadable. Many files fail prettier --check. Recents on recipe screen only cover selected day. Mixed-unit muscle totals wrong until rebuilt. 82 suites print console output. Saved-food delete worklets warning. createTemplate has no idempotency key. Saved-food serving_size has no server bound. Food search passes Open Food Facts and USDA values unclamped. Non-number value still shows 'too large'. round1 copied in label scan, onboarding measurements, Food tab. Three overlapping parser property files. addExerciseToTemplate can add twice after failure. Routes / and /(tabs) both point at home. Onboarding options pre-selected in captures. Goal and Activity move on on tap, no Continue button. loop/NOTES_phase4.md gave wrong row statuses (corrected here).

## Parked
Row 33 groups 3 to 13 and rest of group 2. Row 33 file-name fix and Pillow note. Parser property file merge. Rename customFoodValues.ts. Slim numberEntryBarProperties.render.test.tsx. round1 helper. Remove gymSession.padWeight and unitKg once es and fr may be edited. Move seedOf and unitOf to a pure module (needs permission). Gym leave alert Save during finish check. Detail sheet active flag. Row 23 simulator runs. Scan pipeline hunt. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. 49 id::text queries. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa). Null quiet hours. 0 kcal rule. formatGrams. 403 source. restore and useExportShare busy guard. Entry limit test names confusable. Freeze fails offline (by design). Shared expo-router mock lacks useNavigation.

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female). Deletion: Clerk first, then rows; Clerk 404 = deleted. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Check queueSession() === session before toast or navigation after a write. Whole-number mode reads a comma as thousands separator. Tests importing React Native must be *.render.test.tsx. Tests go in src/__tests__. Jev advisory only. Unsent saves kept after expired session. Repeated report on one task: park and move on. kgPerLb in gym/schedule.go kept on purpose. No Idempotency-Key header without Isa's approval. fast-check not installed; use src/__tests__/helpers/seededPick.ts. Label scan and custom food refuse negative and unreadable figures and blank or zero serving size (Isa to confirm). Row 33 closed as partial at 1458 (time box). Round 1459: flagged Row 33 report not re-checked (no code changed; closing check would be a second round).

Gotchas: Node 22 at ~/.nvm/versions/node/v22.23.5/bin. Jest --ci inside perl alarm, never -u, TZ Australia/Adelaide. Read branch from .git/HEAD; never run git. No prettier --write. Go DB: postgres://localhost:5432/lume_test_local?sslmode=disable, use -count=1. Source-grep tests break on refactors. Prove each fix. jest.mock factories reference only mock* variables. New backend route must be added to tests/authz_routes_test.go. Screenshots never committed. zsh does not word-split $VARS; use bash -c. Run app with EXPO_PUBLIC_API_URL=http://localhost:8080. Simulator UDID AA9F02B4-2BA9-4651-973D-8733ABA5A6AC. Expo rewrites expo-env.d.ts on Metro start (ignored). Never pgrep -fl on node.