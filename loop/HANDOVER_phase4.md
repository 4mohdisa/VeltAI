HANDOVER: Lume, branch loop/phase4, Row 31 (soak and bug hunt), rounds 1244 to 1261

STATUS
No PHASE4_ROWS.md row was newly built. Row 31 stays PARTIAL. Its note has lines for rounds 1246, 1247, 1248, checkpoint 1249, 1252 and 1253. Rounds 1255 to 1257 and the no-change rounds have no line, because those prompts did not ask for one. Nothing is in progress.

BUILT
- 1244 to 1248: every Food tab push is guarded against double taps: add, calendar, Nutrition card, detail sheet, custom food, history and the Insights banner. The banner gets the guard through an onOpen prop on ConsentedInsights and InsightsBanner.
- 1249: phase14Regression.test.ts now expects `<InsightsBanner onOpen={onOpen} />`.
- 1252: usePushOnce() added to src/lib/nav.ts. It returns { pushOnce(href, prepare?), rearm() }. prepare runs only for the push that goes ahead, and the guard re-arms on focus.
- 1252 to 1257: LumeTabBar, food/meals.tsx, (tabs)/gym.tsx, src/app/dashboard/plan.tsx and (tabs)/food.tsx moved to usePushOnce. No hand-written guard is left. oneTapGymLog.test.ts now expects `pushOnce('/gym/log-session')`.
- 1260 and 1261: bug hunts on profile/privacy.tsx and profile/index.tsx found no bug. No files changed.

LAST CHECKPOINT (1258)
tsc 0 errors. Jest 536 of 536 suites, 4,740 of 4,740 tests, 10 snapshots. Go -race 49 packages ok.

DECISIONS
- One shared hook in src/lib/nav.ts, because there is no hooks folder.
- LumeTabBar's plus press calls rearm(), so a failed push can still be retried.
- prepare exists so a blocked second tap does not overwrite the detail sheet's data.
- Focus-return tests store focus callbacks from the local router mock. Use a Set when child components also register callbacks (mealsScreen). To spy on the shared mock, use jest.requireMock('expo-router'), not `import * as`.

GOTCHAS
- Read the branch from .git/HEAD. Never run git.
- Node 22 is at ~/.nvm/versions/node/v22.23.5/bin.
- Jest: --ci only, inside a perl alarm, never -u. Never run prettier --write.
- Go needs LUME_TEST_DATABASE_URL=postgres://localhost:5432/lume_test_local?sslmode=disable.
- zsh: pass file lists as arrays.
- In perl -0pi, a // in the replacement breaks the command. Use python3 -I or Edit instead.
- The React Compiler wraps onPress handlers, so they cannot be deduped by identity.
- Source-grep tests (phase14Regression, oneTapGymLog) break on refactors.
- Never run pgrep -fl on node wrappers.

NEXT
Guard the Profile screen's 13 settings row pushes in src/app/profile/index.tsx with usePushOnce, and add a double-tap test in the existing Profile render test file.

SPOTTED, NOT FIXED
- The export code is duplicated in profile/index.tsx and profile/privacy.tsx, with different share subjects (settings.exportTitle and settings.privacyDetails.exportSubject).
- restore() in profile/index.tsx shows its toast without an account check.
- An export tapped while signed out sends a request with no token and gets a 401.
- A stale comment in gymStreakStripFootnote.render.test.tsx (parked).
- Open from earlier handovers: es and fr text, null quiet hours, 0 kcal rule, formatGrams, server limits, 403 source.