HANDOVER: Lume, branch loop/phase4, Row 31 (soak and bug hunt), rounds 1196 to 1210

STATUS
No PHASE4_ROWS.md row was newly built. Row 31 stays PARTIAL, nothing is in progress, and each round has one line in the Row 31 notes. Round 1210 has no note line: it found no gap and was told to stop without changing files.

The last full checkpoint was round 1206, all green: tsc 0 errors, and Jest 533 of 533 suites, 4685 tests, 10 snapshots. Since then rounds 1207 to 1209 changed files, and only the related suites were run.

BUGS FIXED (each test failed on the old file, and cmp confirmed the restore)
- new-template.tsx: Save double tap guard, a sending ref (round 1197). Pinned in newTemplate.render for edit mode (1197) and create mode (1198).
- Stale data: the screen now reads queueSession() when the save starts. It returns before any toast or navigation if the session changed.
  - food/new-recipe.tsx (1207), test in recipeCreate.render.
  - food/quick-add.tsx (1208), test in quickAdd.render.
  - food/label-scan.tsx (1209), test in labelScan.render.
  - Cause: saveFoodLog (src/lib/data/mutations.ts line 440) returns the row after a change of session. mutations.ts was left unchanged.

TESTS ADDED, NO APP CHANGE
- The ScanReviewCard act warning (1199) was a test-only fix, an inline settle in scanReviewKcalFormat.render.
- src/__tests__/quietHours.property.test.ts (1200): seeded, 18 tests, found no bug.
- A same-act pin for Try again on the feature rating form (1202).

CLEAN ROUNDS
- 1196, 1203: feedback and new-template were already guarded.
- 1204: every retry that re-runs a write already has a sending ref.
- 1205: every storeInSession save already has an account-switch test.
- 1210: gym/schedule.tsx is already keyed by session and guarded.

DECISIONS
- The stale data guard reuses queueSession from @/lib/offline/queue, with no new helper.
- The session expired toast is safe: runOrQueue calls onExpired only while the write is still in its own session.
- canSave is left on state; a ref read during render does nothing.
- No duplicate test files are added when a pin already exists.

GOTCHAS
- Read the branch from .git/HEAD; never run git.
- Node 22 is at ~/.nvm/versions/node/v22.23.5/bin.
- Jest: --ci only, inside a perl alarm, never -u. In zsh, use ${=files}.
- Files named .test.ts run in the node Jest project and cannot render components.
- tapHost wraps each tap in its own act. For a same-tap test, call onPress twice inside one act.
- Prompts have repeated tasks that were already done (1202, 1203). Read the Row 31 notes first.

NOT FIXED / NEXT
- Recommended next: the gym log toast in src/app/(tabs)/index.tsx and the freeze toast in src/app/gym/freeze.tsx. Both are success toasts from child callbacks; check them for the missing session check.
- After a post-switch reply, New Recipe, Quick add and Label scan keep their busy state if the screen stays mounted.
- Parked: store.ts line 207 accepts malformed quiet hours, and the stepper-wrap render property test.
- Custom goals are never saved.
- Quiet hours are device only; the backend has none.
- Many files fail prettier --check.

WAITING ON ISA
- es and fr text for the English-only keys.
- Null quiet hours as "off".
- The 0 kcal rule and the 1143 and 1144 decisions.
- formatGrams: one decimal or whole grams.
- The space before "g".
- The server limits.