# Lume Loop Notes: Phase 4 (round 1308, RUNNING)
Goal: every row BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push, merge, switch or run git. Owner steps: OWNER_CHECKS_phase4.md.
Rules: English only (es and fr untouched). Never action ask. Never prettier --write. Never jest -u. One follow-up per flagged task, then park. Prompts: MAX 5 numbered steps, one component per prompt. Every prompt states the loop/phase4 only rule. Every prompt ends DONE, CHECKED, BLOCKED, NEXT.

## Checkpoint
Last full verify 1304 green: tsc 0, Jest 547 suites, 4,813 tests, 10 snapshots, Go -race 49 packages ok, migrations 10 of 10, secrets clean, manifest OK.
Next full verify on the next checkpoint round.

## Row 31 exit
Clean rounds since last bug: 0 of 10 (restarted after bug 1305).
Bugs: 1235 1236 1237 1246 1248 1263 1264 1268 1273 1281 1284 1286 1287 1288 1289 1291 1292 1293 1294 1295 1296 1298 1303 1305.
Not counted: gate, pin, render, closing-check, sweep, no-change, refactor, wording, checkpoint rounds; 1277 1279 1282 1290 1297; 1298 diagnosis and fix rounds (1299, 1300); 1302 (rejected prompt); 1304 checkpoint; 1306 gym summary unit fix; 1307 (no change, blocked on Isa).

## Status
All rows BUILT, none EXACT (Maestro not installed). Owner checks pending: 20, 23, 26, 27, 32. Row 31 PARTIAL. Rows say built, never verified (Isa verifies).

## Code notes
Push guard: usePushOnce in src/lib/nav.ts. Update source-grep tests after each change.
Export: useExportShare() in src/lib/exportShare.ts. Subject settings.exportTitle.
Gym session: seedOf(row), inputFor(unit), unitOf(values, weightUnit) in src/app/gym/session.tsx. unitOf = values.weight_unit ?? user unit.
LastSets carries weight_unit (gymRange.ts). New-set unit: plan, then last session, then user's weight unit.
Celebration: log-session.tsx uses useUnitPreferences().weight. kg Math.round, lb converts exact kg once. Dash when no minutes derive.
Muscle volume: backend sums in kg (ComputeMuscleVolume, weight missing = 1.0). App converts with kgToDisplay in volumeOf.
Formatting: -0 guarded with || 0 in formatNumber, formatWeight, formatVolume, formatHeight, formatMass, formatEnergy.
Parity: Go DeriveGoals and app deriveTargets agree on six cases (1285).

## Fixed
1187 1189 1193 1197 1207 1208 1209 1217 1222 1223 1225 1227 1229 1231 1233 1235 1236 1237 1238 1241 1243 1244 1246 1247 1248 1262 1263 1264 1265 1266 1268 1269 1273 1274 1281 1284 1286 1287 1288 1289 1291 1292 1293 1294 1295 1296 1298 1303 1305 1306.
Closed (not bugs or intended): 1211 1214 1215 1218 1220 1226 1228 1232 1234 1240 1242 1271 1276 1277 1278 1280 1285 1307.

## Loop queue
Round 1308: summary template '@ {{weight}}{{unit}}' missing space (en only, in progress).
Later: dedupe busy and stale guard shared by restore and useExportShare (refactor).
Later: Go 'active' activity level vs app ActivityLevel (Isa decision 8).
Later: same-frame second Finish on root /gym/session (Isa decision 7).
Later: fold the five rounded 0.453592 literals onto one constant (refactor).
Later: weight_unit has no check constraint (migration).
Later: stored muscle totals stay mixed kg and lb until rebuilt (server side).

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec 2026. Run one live scan, rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro. Set a +clerk_test E2E_EMAIL.
3. Apple, RevenueCat and hosted steps: OWNER_CHECKS_phase4.md.
4. Project Prettier config.
5. Approve removing unused settings.privacyDetails.exportSubject from en, es and fr.
6. Name the screen and button for the save-before-confirm food bug, if still seen.
7. Decide whether root-opened /gym/session same-frame Finish needs a guard.
8. Decide Go 'active' (1.725) activity level: add to app or remove from Go.
9. Decide the comma in whole-number mode (NumberEntryBar).
10. Decide the lb label for the gym value box (gymSession.unitKg), and whether muscle volume numbers get a unit label.
11. Decide bodyweight reps in /gym/muscles volume: option a keep them (stop lb conversion of that part), option b count them as 0 and rewrite gymMuscles.volumeNote in en, es, fr (plus backend change and TestComputeMuscleVolumeBodyweightDefault).

## Blocked on Isa (do not retry)
Product, shared helper, platform, copy, feedback switch, tooling: OWNER_CHECKS_phase4.md. Copy (es and fr off limits).
Gym value box always says kg (gymSession.unitKg). Lb users see kg next to lb values. Needs an en only key. Do not retry.
Comma in whole-number mode gives 125 for '12,5'. Product call. Do not retry.
Muscle volume unit label (lb key). Same question as the value box.
Bodyweight reps in /gym/muscles volume (weight 1 server rule, option a or b). Do not retry.

## Not fixed (spotted)
Lint import rules. expo export. Plan uses UTC when zone unreadable. Many files fail prettier --check. Closing scanner during barcode lookup can open detail sheet. Saved food and streak freezes bypass queue. Stale comment in gymStreakStripFootnote.render.test.tsx. settings.privacyDetails.exportSubject unused. Save-before-confirm food bug: no repro. Recents on recipe screen only cover selected day (product choice). Lb celebration shows one decimal, kg whole kg. Shared expo-router mock in render/setup.ts has no useNavigation. Decimal mode: pasted '1,234' read as 1.234. Restore and useExportShare each build their own busy and stale guard. Go 'active' not in app ActivityLevel. Five rounded 0.453592 literals in backend. weight_unit has no check constraint. Muscle volume: bodyweight reps count as weight 1 on server only (see Blocked).

## Parked
Row 23 simulator runs. Nested RN-screens dedupe. Scan pipeline hunt. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn (76 suites print console output). ARCHITECTURE.md out of date. 49 id::text queries. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa). Router.push not cleared in measurements.render.test.tsx. es and fr text, null quiet hours, 0 kcal rule, formatGrams, server limits, 403 source. About 60 old /tmp/*.bak files (not ours, leave alone).

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female). Screens refuse a goal below the floor; store clampCalories only raises or lowers as a backstop. Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Refused input saves nothing. Stale data: check queueSession() === session before any toast or navigation after a write. Double tap guard: ref checked at handler start, never cleared. Whole-number mode reads a comma as a thousands separator. Volume rounding in MuscleChart formatVolume (1288, 1292). Celebration dash when no minutes derive (1289). A test importing React Native must be *.render.test.tsx. Gym tests live under src/__tests__/render, never under src/app. Jev ask rejected (no-ask rule). Jev signals advisory only. Prompts capped at 5 steps. Muscle volume split: backend 1299 (kg sum), app 1300 (display unit). Unsent saves after expired session are kept and sent after sign in; cleared only if a different account signs in. Prompts must state the loop/phase4 only rule. Round 1308 took Jev's candidate (template space) over the blocked bodyweight item: concrete user visible defect, en only, no Isa decision needed.

Gotchas: Node 22 at ~/.nvm/versions/node/v22.23.5/bin. Jest --ci only, inside perl alarm, never -u. Timezone Adelaide. Read branch from .git/HEAD; never run git. Do not run prettier --write. Go DB: postgres://localhost:5432/lume_test_local?sslmode=disable. Pass changed test files to Jest separately. Source-grep tests break on refactors. Spy on expo-router with jest.requireMock. React Compiler wraps onPress. Never pgrep -fl on node wrappers. Prove each new test by removing its fix first. Stored patterns keep old totals until rebuilt.