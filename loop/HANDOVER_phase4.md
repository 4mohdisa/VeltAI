HANDOVER: Lume, branch loop/phase4, rounds 1560 to 1575

STATUS
No PHASE4_ROWS.md row changed status. 39 of 41 rows are BUILT. Row 23 (no Maestro run) and Row 31 (soak) are PARTIAL. The last checkpoint (1574) was green: tsc 0 errors, Jest 620 suites, 5224 tests, 10 snapshots, and npm run verify exited 0 (Go race 49 ok, migrations ok, secrets scan clean, privacy manifest OK). Rounds 1574 and 1575 found no bug, so the clean streak stands at 2 if a checkpoint counts. Row 31 notes have lines for every round up to 1575.

BUILT (Row 31; each fix had a failing test first and a mutation check)
- 1560: a reopened delete account screen opens on the running delete (src/app/profile/delete-account.tsx).
- 1562: saveFood keeps a saved food on a 401 and shows the sign-in message (src/lib/data/mutations.ts).
- 1565, 1566, 1570: calorie floor. A new helper, withCalorieFloor (src/lib/onboarding/deriveTargets.ts), is used by deriveTargets, onboardingPayload and setMeasurements (src/lib/stores/onboarding.ts). A sex change raises the stored target; it is never lowered.
- 1564, 1572: property tests in src/lib/onboarding/goalProperties.test.ts.
- 1573: closing a scan screen mid-photo now does nothing (label-scan.tsx, photo-capture.tsx; test cameraCloseMidCapture.render.test.tsx).

IN PROGRESS
Nothing open. Next in rotation is 1576, property tests on logic. Suggested target: basisOf in src/lib/food/detailSubject.ts and the serving rescale.

DECISIONS
- Floors are 1500 male, 1200 female, 1500 other; they are unchanged. Clamping lives in one helper so the preview, the store and the submission agree.
- Never run git; read .git/HEAD to confirm the branch.
- Checkpoint rounds change no files. Confirm that with checksums (sort by path; find order varies).
- No PHASE4_ROWS.md line is duplicated when it already exists.

GOTCHAS
- Run Jest from the repo root inside bash -c, because zsh does not split $FILES. Use --runTestsByPath for lists.
- Module-level stores persist across tests: reset them in beforeEach.
- phase14Regression.test.ts pins screen source text.
- Logs go in /tmp/lume-soak/.
- Prompts sometimes conflict with the rules (for example "git branch" versus never run git; OWNER_CHECKS parking versus step 5). Follow the stricter rule and say so.

SPOTTED, NOT FIXED (for Isa)
- The server's PUT /api/goals check (backend/internal/goals/goals.go:405) uses a 1200 floor when sex is unknown; the app uses 1500.
- A serving edited and then edited back can drift a few kcal, because basisOf rescales from the row's rounded values (10 kcal at 7 g becomes 9 kcal after 3 g and back). This is not yet parked in OWNER_CHECKS_phase4.md.
- A saved food or meal refused with a 4xx other than 401 stays in the list with no message.
- The food flow has no undo.
- goalProperties.test.ts keeps its own seeded generator (parked).