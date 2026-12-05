HANDOVER: Lume, branch loop/phase4, rounds 1545 to 1559

STATUS
No row in PHASE4_ROWS.md changed status. 39 of 41 rows are BUILT; 23 (no Maestro) and 31 (soak) are PARTIAL. Last checkpoint (round 1559) was green: tsc 0 errors, Jest 618 suites, 5,195 tests, 10 snapshots. No Go file changed, so no Go race run. Rounds 1553 and 1558 fixed bugs, so the soak clean streak is 0.

BUILT (Row 31; each fix had a failing test first, then a mutation check)
- 1545: Ask Lume (src/app/ai-query.tsx) and useAIQuery (src/lib/data/aiBrain.ts) do nothing after the screen closes: no paid AI call, consent screen, toast or paywall.
- 1546, 1548, 1549: insights feed, morning brief card and scan calibration were already safe; tests only.
- 1550, 1555: two tests that pinned old behaviour or text were corrected (aiBrain.briefProfile.test.ts, phase14Regression claim 3).
- 1551, 1552: photo capture and label scan ignore a consent check that lands after the screen closes.
- 1553: new shared hook useStillHere in src/lib/useMounted.ts (screen still open and same session). Label scan and photo capture both use it.
- 1557: delete account review, clean.
- 1558: src/app/profile/delete-account.tsx holds the in-flight delete in a module-level zustand store keyed by queue session. A reopened screen shows it and sends no second delete.

IN PROGRESS
Nothing open.

DECISIONS
- The delete store is keyed by session, not account: in local dev the account is always undefined, and the account-deleted purge (clearQueue) always starts a new session.
- A successful delete keeps its mark, so back can't step the flow backwards during the route to onboarding. A failure clears it so the user can retry.
- ownerGuard can't be read by a screen, so it was not reused there.

GOTCHAS
- Run Jest from the repo root, or the @/ paths fail.
- phase14Regression.test.ts pins screen source text; refactors can break it.
- Module-level stores persist across tests: settingsDeleteAccount calls closeQueueSession in beforeEach.
- Running only named test files missed a regression once; checkpoints matter.

SPOTTED, NOT FIXED
- PHASE4_ROWS.md has no lines for rounds 1554 to 1558 (1558 is a real fix).
- MorningBriefCard has hard-coded English ("Good morning", "Good afternoon", "Good evening", "Read more").
- Saved foods' Add has no double-tap guard (Isa to decide).
- Win back: Back falls back to Home, Not now to Subscription (Isa to decide).

NEXT
Bug hunt on the delete account reopen path, then add the round 1558 line to PHASE4_ROWS.md.