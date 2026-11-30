HANDOVER, loop/phase4, after round 852

ROWS
36 of 39 built (per notes, not rechecked). PARTIAL: 9, 23, 31. Owner check pending: 20, 26, 27. No status changed this session.

IN PROGRESS
Nothing half-edited.

DONE (row 31)
- 836: gym step key Go tests pass.
- Withdrawal notice: WithdrawalNotSavedError.
- Insights: skeletons until first brain read ends.
- ai-consent: saved-behind state; item 19 re-read on focus.
- Account switch, content keyed by queue session: ai-query (14), feedback and leaving (12), food/history, integrations, scan-calibration (16).
- 843 insights hunt: no bug.

CHECKED
Last full Jest, round 840: 430 suites, 3,779 tests, 18 act warnings, tsc 0. Targeted since; last tsc 0 (852). Not run: full Jest since 840, simulator, Maestro, device. Next full run: 855.

FILES
src/app/{ai-consent,ai-query,insights}.tsx; src/app/profile/{privacy,feedback,leaving,integrations,scan-calibration}.tsx; src/app/food/history.tsx; src/lib/ai/consent.ts; src/lib/data/session.ts; src/__tests__/render/*AccountSwitch*; loop/NOTES_phase4.md.

DECISIONS
- Pattern: key={session} via useSyncExternalStore(subscribe, queueSession), plus storeInSession. No shared helper.
- Unsent feedback text and leaving reason go at session end; old assertions changed.
- ai-consent counts only a change to given, same session: server 403 opens it while the device says yes.
- Withdrawal notice reuses preferences.food.saveFailed (English fallback in es, fr).

GOTCHAS
Node 22; jest --ci, never -u; no git. Tests never under src/app (become routes). phase14Regression pins consent lines. Hold setItem to test the switch window.

NOT FIXED
- On-screen content stays until the queue stores a switch (needs queue.ts).
- api.ts: no account check after the token wait; A's write could use B's token (not reproduced).
- Fast A to B to A may keep B's data in stores (not reproduced).
- OAuth page stays open after a switch.
- Ask Lume: 402 shows "no answer"; 403 clears the question; possible double send.
- Consent: "Check your connection" on device-only failure; silent when behind.
- createExercise validates before the repeat check; repeat answers 201.
- Failed insight dismissal is silent.
- PHASE4_ROWS.md: 850 line lists integrations and scan-calibration as open; no line for 838-840, 843-848 or 851.

ISA
queue.ts edit (step key, gap 2), item 10 and withdrawal rulings, withdrawal copy, backend deploy, feedback dedup; others in notes.

NEXT
src/components/food/RecipesList.tsx, same fix (it logs recipes: care with the write). Then bug 13, goals.tsx typed-text check, full Jest at 855. Clean hunts were 1 of 10; Isa decides on a reset after 844.