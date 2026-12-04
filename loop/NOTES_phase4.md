# Lume Loop Notes: Phase 4 (round 1320, next)
Goal: every row BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push, merge, switch or run git. Owner steps: OWNER_CHECKS_phase4.md.
Rules: English only (es, fr untouched). Never action ask. Never prettier --write. Never jest -u. One follow-up per flagged task, then park. Prompts up to 5 numbered steps (loop rejects 6). Every prompt ends DONE, CHECKED, BLOCKED, NEXT.

## Checkpoint
Last full checkpoint 1313 green: tsc 0, Jest 549 suites, 4,826 tests, 10 snapshots; Go -race 49 ok; migrations passed; secrets clean; manifest OK.
Lint clean at 1314. 1317 NumberEntryBar and gym suites green (75 suites, 468 tests), tsc 0, eslint clean.
1319: checkpoint re-sent as a 5-step prompt (first version rejected for 6 steps). Full tsc, full Jest, Go -race.

## Row 31 exit
Clean rounds since last bug: 0 of 10 (1317 pasted decimal bug).
Bugs: 1235 1236 1237 1246 1248 1263 1264 1268 1273 1281 1284 1286 1287 1288 1289 1291 1292 1293 1294 1295 1296 1298 1303 1305 1315 1316 1317.
Not counted: gate, pin, render, closing-check, sweep, no-change, refactor, wording, checkpoint, follow-up, read-only rounds; 1277 1279 1282 1290 1297; 1298 fix rounds; 1302; 1304; 1306 to 1309; 1311 to 1314; 1318 (refactor); 1319 (checkpoint).

## Status
All rows BUILT, none EXACT (Maestro not installed). Owner checks pending: 20, 23, 26, 27, 32. Row 31 PARTIAL. Rows say built, never verified (Isa verifies).

## Code notes
Push guard: usePushOnce in src/lib/nav.ts. Update source-grep tests after each change.
Export: useExportShare() in src/lib/exportShare.ts.
Gym session: seedOf(row), inputFor(unit), unitOf(values, weightUnit) in src/app/gym/session.tsx. Root /gym/session: leavingRef cleared by a useEffect on states (1316).
Muscle volume: backend sums in kg (weight missing = 1.0). App converts with kgToDisplay in volumeOf.
Formatting: -0 guarded with || 0 in all formatters. Property test in src/__tests__/unitsSigned.properties.test.ts.
Decimal entry: NumberEntryBar sanitise. Whole-number mode: comma is a thousands separator. Decimal mode: comma is a thousands separator only if the whole text is grouped in thousands (1315). Point-grouped with decimal comma: POINT_GROUPED drops the points (1317). Default cap 6 refuses '12.345,678' whole.
Parity: Go DeriveGoals and app deriveTargets agree on six cases (1285).

## Fixed
1187 1189 1193 1197 1207 1208 1209 1217 1222 1223 1225 1227 1229 1231 1233 1235 1236 1237 1238 1241 1243 1244 1246 1247 1248 1262 1263 1264 1265 1266 1268 1269 1273 1274 1281 1284 1286 1287 1288 1289 1291 1292 1293 1294 1295 1296 1298 1303 1305 1306 1308 1315 1316 1317.
Closed (not bugs or intended): 1211 1214 1215 1218 1220 1226 1228 1232 1234 1240 1242 1271 1276 1277 1278 1280 1285 1307.

## Loop queue
1319: full tsc, full Jest and Go -race checkpoint (no file changes unless red).
Next: 1320: refactor, shared busy and stale guard for restore and useExportShare.
Later: mutation proof of bodyFromOnboarding unit-path tests (1312); add lb, in, null unit, null value cases.
Later: fold 0.453592 and 2.54 literals onto shared constants (refactor).
Later: Go 'active' activity level vs app ActivityLevel (Isa decision 8).
Later: weight_unit has no check constraint (migration).
Later: stored muscle totals stay mixed kg and lb until rebuilt (server side).

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec 2026. Run one live scan, rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro. Set a +clerk_test E2E_EMAIL.
3. Apple, RevenueCat and hosted steps: OWNER_CHECKS_phase4.md.
4. Project Prettier config.
5. Approve removing unused settings.privacyDetails.exportSubject from en, es and fr.
6. Name the screen and button for the save-before-confirm food bug, if still seen.
7. Decide Go 'active' (1.725) activity level: add to app or remove from Go.
8. Confirm 1315 and 1317 readings: '1,234.5' gives 1234.5; '0,500' gives 0.5; '1.234,5' gives 1234.5; '1.234' stays 1.234; '12.345,678' is refused at the 6 character cap.
9. Decide the comma in whole-number mode (NumberEntryBar).
10. Decide the lb label for the gym value box, and whether muscle volume numbers get a unit label.
11. Decide bodyweight reps in /gym/muscles volume: a keep, or b count as 0 (plus volumeNote copy in en, es, fr and a backend change).
12. Approve es and fr edit for plannedSetsWeight (add the space before unit).

## Blocked on Isa (do not retry)
Gym value box always says kg (gymSession.unitKg). Needs an en only key.
Comma in whole-number mode gives 125 for '12,5'. Product call.
Muscle volume unit label (lb key). Same question as the value box.
Bodyweight reps in /gym/muscles volume (weight 1 server rule, option a or b).
es and fr plannedSetsWeight have no space before unit. Needs Isa's OK.

## Not fixed (spotted)
Expo export. Plan uses UTC when zone unreadable. Many files fail prettier --check. Closing scanner during barcode lookup can open detail sheet. Saved food and streak freezes bypass queue. Stale comment in gymStreakStripFootnote.render.test.tsx. settings.privacyDetails.exportSubject unused. Save-before-confirm food bug: no repro. Recents on recipe screen only cover selected day. Lb celebration shows one decimal, kg whole kg. Shared expo-router mock in render/setup.ts has no useNavigation. Go 'active' not in app ActivityLevel. Five rounded 0.453592 literals in backend. weight_unit has no check constraint. Muscle volume: bodyweight reps count as weight 1 on server only. Stored mixed-unit muscle totals wrong until rebuilt. 76 suites print console output. hooks.ts bodyFromOnboarding converts inches with its own 2.54. HeightUnit 'ftin' in app vs server 'in' (harmless while onboarding sends cm only). A same-frame second Finish tap can still open the 'already logged' sheet. restore and useExportShare each build the same busy-and-stale guard (queued as refactor).

## Parked
Row 23 simulator runs. Nested RN-screens dedupe. Scan pipeline hunt. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. 49 id::text queries. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa). Router.push not cleared in measurements.render.test.tsx. es and fr text, null quiet hours, 0 kcal rule, formatGrams, server limits, 403 source. About 60 old /tmp/*.bak files (not ours, leave alone). Kg celebration rounding.

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female). Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Stale data: check queueSession() === session before any toast or navigation after a write. Double tap guard: ref checked at handler start, never cleared. Whole-number mode reads a comma as a thousands separator. Decimal mode: comma is a thousands separator only if the whole text is grouped in thousands (1315); point-grouped with decimal comma reads as decimal comma (1317). A test importing React Native must be *.render.test.tsx. Tests go in src/__tests__, never src/app. Jev signals advisory only. Prompts capped at 5 numbered steps. Unsent saves after expired session are kept and sent after sign in; cleared only if a different account signs in. Refactors do not count toward the Row 31 exit. Bodyweight reps in muscle volume stay weight 1 (volumeNote copy). Round 1312 pin tests: mutation proof parked.

Gotchas: Node 22 at ~/.nvm/versions/node/v22.23.5/bin. Jest --ci only, inside perl alarm, never -u, TZ Australia/Adelaide. Read branch from .git/HEAD; never run git. Do not run prettier --write. Go DB: postgres://localhost:5432/lume_test_local?sslmode=disable. Source-grep tests break on refactors. Prove each new test by removing its fix first. zsh does not split $vars; pipe file lists into while read.
