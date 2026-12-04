# Lume Loop Notes: Phase 4 (round 1272, RUNNING)
Goal: every row BUILT or EXACT, soak exit met. Branch loop/phase4 only. Never push, merge, switch or run git. Owner steps: OWNER_CHECKS_phase4.md.
Rules: English only (es and fr untouched). Never action ask. Never prettier --write. Never jest -u. One follow-up per flagged task, then park. Prompts: max 8 numbered steps, up to 3 same-kind screens. Prompts end DONE, CHECKED, BLOCKED, NEXT.

## Checkpoint
1272 (now): tsc, Jest --ci, Go -race. Clears the 'tests not run' flag from 1271. Adds Row 31 note lines for 1263 and export helper.

## Row 31 exit
Clean rounds since last bug: 0 of 10. Last bug 1268. Clean: 1234, 1238, 1240. Bugs: 1235, 1236, 1237, 1246, 1248, 1263, 1264, 1268. Gate, pin, render, closing-check, sweep, no-change, refactor and checkpoint rounds do not count.

## Status
All rows BUILT, none EXACT (Maestro not installed). Owner checks pending: 20, 23, 26, 27, 32. Row 31 PARTIAL.

## Push guard
usePushOnce in src/lib/nav.ts (pushOnce, rearm). Used in tab bar, Food, Gym, plan, meals and Profile settings rows. Update source-grep tests after each change.

## Export
useExportShare() in src/lib/exportShare.ts, used by profile/index.tsx and profile/privacy.tsx. Signed-out tap shows onboarding.sessionExpired and sends no request. Share subject settings.exportTitle.

## Fixed
1187 1189 1193 1197 1207 1208 1209 1217 1222 1223 1225 1227 1229 1231 1233 1235 1236 1237 1238 1241 1243 1244 1246 1247 1248 1262 1263 1264 1265 1266 1268 1269.
Closed: 1211 1214 1215 (not a bug) 1218 1220 1226 1228 1232 1234 1240 1242 1271 (SaveFood: no such component; one-tap adds are intended).

## Loop queue
1272: checkpoint. Then Row 31 bug hunts (gym log-session double submit and stale save; food search and recents after a write) until the exit rule is met.

## NEXT (Isa)
1. URGENT: Gemini scan model shuts 1 Dec 2026. Run one live scan, rotate LUME_TEST_GEMINI_API_KEY.
2. Install Maestro. Set a +clerk_test E2E_EMAIL.
3. Apple, RevenueCat, hosted steps: OWNER_CHECKS_phase4.md.
4. Project Prettier config.
5. Product questions: see Blocked list.
6. Approve removing unused settings.privacyDetails.exportSubject from en, es and fr (needs es and fr edit).

## Blocked on Isa (do not retry)
Product, shared helper, platform, copy, feedback switch and tooling items as listed in OWNER_CHECKS_phase4.md. Copy (es and fr off limits): consent, win back, leaving, paywall terms, legal, FAQ, gym duration.

## Not fixed (spotted)
Lint import rules. expo export. Plan uses UTC when zone unreadable. Half-down rounding (1.15 kg shows 1.1). Number bar whole mode turns 12.5 into 125. Many files fail prettier --check. Closing scanner during barcode lookup can open detail sheet. Saved food and streak freezes bypass queue. Stale comment in gymStreakStripFootnote.render.test.tsx. settings.privacyDetails.exportSubject unused in en, es and fr. Export code duplicated in profile/index.tsx and profile/privacy.tsx (different subjects). restore() toast account check (fixed 1263).

## Parked
Row 23 simulator runs. Nested RN-screens dedupe. Scan pipeline hunt. GET /api/food/logs timeout in full runs. 342 console.error, 115 console.warn. ARCHITECTURE.md out of date. 49 id::text queries. Unset LUME_TEST_DATABASE_URL skips TestPG silently. react-test-renderer deprecation (Isa). Router.push not cleared in measurements.render.test.tsx. Open from earlier handovers: es and fr text, null quiet hours, 0 kcal rule, formatGrams, server limits, 403 source.

## Decisions
Local Postgres and sandbox keys only. Deploys are Isa's. English only. Calorie floor 1500 (1200 female). Goals refuses below floor, never raises. Deletion: Clerk first, then rows; Clerk 404 counts as deleted. AI consent per account. Only purchases.ts imports RevenueCat. No food, body or workout values in analytics. Analytics and notifications off by default. Snapshots by hand, never -u. Writes kept on 5xx, 429, 408, timeout, lost connection, 401. Refused input saves nothing. Stale data: check queueSession() === session before any toast or navigation after a write. Double tap guard: ref checked at handler start. Export subject: settings.exportTitle. Export account check uses queueAccount(). Jev ask (88%) rejected in 1271: Isa's no-ask rule, and the SaveFood question was answered by grep.

Gotchas: Node 22 at ~/.nvm/versions/node/v22.23.5/bin. Jest --ci only, inside perl alarm, never -u. Timezone Adelaide. Read branch from .git/HEAD; never run git. Do not run prettier --write. Go DB: postgres://localhost:5432/lume_test_local?sslmode=disable. Pass changed test files to Jest separately. Source-grep tests break on refactors. Spy on expo-router with jest.requireMock. React Compiler wraps onPress. Never pgrep -fl on node wrappers.