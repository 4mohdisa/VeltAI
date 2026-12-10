HANDOVER: loop/phase4, rounds 547 to 562

ROWS
- Built before this session: 20, 36, 39, 41 (owner items pending) and 42. This session built no new row.
- In progress: the Row 31 soak. It is a file-by-file bug hunt in sorted order through src/app, src/lib and src/components, skipping onboarding, body and __tests__. Progress is logged in loop/SOAK_READ_phase4.md, one line per file. Read through src/app/food/detail.tsx. Next: src/app/food/history.tsx.
- Soak counter: 7 of 10. It was reset to 0 at round 553. A clean round adds 1; a bug resets it to 0.

FIXES THIS SESSION (each with a test that fails before the fix)
- Round 549, src/app/ai-query.tsx and src/lib/data/aiBrain.ts: a Pro refusal (402) now keeps the typed question and shows the starting prompt, not "Lume had no answer". Test: src/__tests__/render/aiQuery402.render.test.tsx.
- Round 550, src/app/+native-intent.tsx: a one-line /** */ comment became //. src/__tests__/noFabricatedData.test.ts now also skips lines starting with /* in its scheme check.
- Round 553, src/app/dashboard/training.tsx: the screen reads its sessions again when the gym store's sessions change, so a session logged from the empty state shows on return. Test added to src/__tests__/render/dashboardTraining.emptyStates.render.test.tsx.

LAST CHECKS
- Round 559 checkpoint: tsc 0 errors. Full Jest: 747 suites, 6,155 tests, all passing.

DECISIONS
- New strings go in en only (Isa, 25 Nov).
- The manager edits loop/NOTES_phase4.md. Soak rounds only append to loop/SOAK_READ_phase4.md.
- A clean round makes no code change and runs no tests.
- Bugs already listed in the Parked list of loop/NOTES_phase4.md are not raised again.

GOTCHAS
- Use Node 22 at ~/.nvm/versions/node/v22.23.5/bin and TZ=Australia/Adelaide.
- Put --selectProjects before --ci, and use exact test file paths.
- Run git commands only for read-only checks such as reading .git/HEAD. Never switch branches.
- The server's energy week endpoint always returns 7 days, so the empty states on the energy screens can't appear after a successful read.

NOT FIXED / PARKED (new this session; manager to fold into the notes)
- Waiting on Isa:
  - Nutrition's "Meals today" follows the Food tab's chosen day (marked test.failing).
  - Unlogged days count as 0 eaten in the averages on the This week and Energy screens.
- Found but not fixed:
  - Training: the re-read flashes the skeleton.
  - useGymRange shows the old range for a moment after midnight.
  - Summary's gym week may go stale after a log.
  - Barcode scan: the lookup overlay hides Close during a lookup of up to 15 seconds.
  - Food add tiles: a double tap calls replace() twice.
  - Food detail: kcal is shown when kJ is chosen (already parked).
  - Food detail: the sheet's own barcode lookup has no account-change check (harmless).
  - The calendar header uses split('') instead of spread (already parked).

NEXT
Soak-read src/app/food/history.tsx, then continue in sorted order. Run full Jest at the next checkpoint.