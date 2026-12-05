# Lume Loop Notes: Phase 4 (round 1477)
Goal: every row BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never run git (read .git/HEAD). Owner steps: OWNER_CHECKS_phase4.md.
Rules: English only (es, fr untouched). Never action ask. Never prettier --write. Never jest -u. One follow-up per flagged task, then park. Simulator only in row 23 and soak rows. Prompts up to 8 steps. End prompts with DONE, CHECKED, BLOCKED, NEXT.

## Status
33 rows. 32 BUILT (owner check pending: 20, 23, 26, 27, 32). Row 33 BUILT partial (groups 3 to 13 parked). 23 PARTIAL (Maestro not installed). 31 PARTIAL (soak). None EXACT.

## Row 31 soak
Clean rounds: 1 of 10 (1475). Resets: 1463 (gym late history unit), 1464 (plan default unit), 1467 (whole-number rounding, BigInt), 1474 (label scan fibre).
1475: servingToCanonical property test, 11 tests.
1476: code read of src/app/food/detail.tsx and applyGrams. No new bug, no source change. 0 g food saveable: waiting on Isa (item 4).
1477: property test on basisOf and presetsFor (src/lib/food/detailSubject.ts). Issued, result pending.
Methods rotate one per round. Queue: parser property test, number entry property test. Random Maestro only after Maestro is installed.
Spotted: presetsFor rounds the as logged chip (37.5 g offers 38 g). Design choice for Isa. Amounts above about 1.8e305 become Infinity after x1000 (no screen reaches it).

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec 2026. Run one live scan, rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro. Set a +clerk_test E2E_EMAIL.
3. Apple, RevenueCat and hosted steps: OWNER_CHECKS_phase4.md. Check hosted migrations (section 6) first. Deploy backend before ship.
4. Decide: double tap log on recipes and saved meals; server clamp for food search; refuse negative or unreadable macros and blank or zero serving size (confirm); refuse 0 reps; rename after timeout (keep first or update); unknown units oz and slice; uncapped decimal overflow (pin or fix); dev warning bar (add dev keys or hide); as logged chip rounding (keep one decimal or whole).
5. es and fr text for labelScan strings and gymSession.padWeightUnit.
6. Allow moving seedOf, unitOf and saved unit logic into a pure module.
7. Write the 43 optional platform packages into package-lock.json?
8. Row 33: keep earlier notes history? Ranked ChatGPT fixes come back as rows.

## Blocked on Isa (do not retry)
Unit label and gym value items, Idempotency-Key on saved food, gym template and recipe create, hosted unit migrations, server bound for recipe and saved-meal logs, blank macro as 0 g, '1,000' parsing, addExerciseToTemplate unqueued POST, non-ASCII digits dropped, minus sign in entries, rename after timeout, refuse 0 reps, uncapped decimal overflow, unknown units save as grams, 0 g food save, as logged chip rounding.

## Parked
Row 33 groups 3 to 13. Parser property file merge. Rename customFoodValues.ts. Slim numberEntryBarProperties.render.test.tsx. round1 helper (copied in three places). Remove gymSession.padWeight and unitKg once es and fr may be edited. Gym leave alert Save during finish check. Detail sheet active flag. Row 23 simulator runs. Scan pipeline hunt. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. 49 id::text queries. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa). Null quiet hours. 0 kcal rule. formatGrams. 403 source. restore and useExportShare busy guard. Shared expo-router mock lacks useNavigation. Require cycle hooks.ts and mutations.ts (debugger warning bar). Session ended toast on launch in local dev (401). Sign in progress dots show 7 of 11. Weight caption shows raw codes. customFoodValues.ts name misleading. Plan uses UTC when zone unreadable. Many files fail prettier --check. Recents on recipe screen only cover selected day. Mixed-unit muscle totals wrong until rebuilt. 82 suites print console output. Saved-food delete worklets warning. createTemplate has no idempotency key. Saved-food serving_size has no server bound. addExerciseToTemplate can add twice after failure. Routes / and /(tabs) both point at home. Goal and Activity move on tap, no Continue button. Shared Button has no double press guard. Heaviest set with no reps saves first set's reps. NumberEntryBar maxLength default 6, other pads 5. Decimal entries of 400 or more digits read as unset. Lone '.' shows in gym set and plan boxes. Planned values pad: typing 0 shows 0 in pad, box shows 1. verify chains gates with &&, so one red gate hides the rest. Label scan saves ml as quantityG (data model decision). /tmp/lume_screen_pack/launch.png not in INDEX.txt. gymSession.padWeight and unitKg unused. Handover said Row 33 DIFFERENT: stale, row is BUILT partial.

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female). Deletion: Clerk first, then rows; Clerk 404 = deleted. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Check queueSession() === session before toast or navigation after a write. Whole-number mode reads a comma as thousands separator. Tests importing React Native must be *.render.test.tsx. Tests go in src/__tests__. Jev advisory only. Unsent saves kept after expired session. Repeated report on one task: park and move on. kgPerLb in gym/schedule.go kept on purpose. No Idempotency-Key header without Isa's approval. fast-check not installed; use seededPick.ts. Label scan and custom food refuse negative and unreadable figures and blank or zero serving size (Isa to confirm). Dev warning bar kept in dev mode. Gym set unit stored with the row when filled in. Plan form starts on the user's weight unit. Uncapped decimal entries pinned as unset (1468). 1477: property test on basisOf and presetsFor chosen over Jev's ask (ask not allowed).

Gotchas: Node 22 at ~/.nvm/versions/node/v22.23.5/bin. Jest --ci inside perl alarm, never -u, TZ Australia/Adelaide. Read branch from .git/HEAD; never run git. Go DB: postgres://localhost:5432/lume_test_local?sslmode=disable, use -count=1. Source-grep tests break on refactors. Prove each fix. jest.mock factories reference only mock* variables. New backend route must be added to tests/authz_routes_test.go. Screenshots never committed. zsh does not word-split $VARS; use bash -c. Simulator UDID AA9F02B4-2BA9-4651-973D-8733ABA5A6AC. Never pgrep -fl on node.
