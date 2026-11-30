HANDOVER, loop/phase4, after round 835

ROWS
36 of 39 built per earlier handover, not rechecked. PARTIAL: 9, 23, 31. Owner check pending: 20, 26, 27. No row changed status this session.

IN PROGRESS
Nothing half-edited. Item 10 gap 2: backend done; app does not send the key, so the gap stays open.

DONE (row 31)
- aiBrain.reads teardown: proven cause of the worker exit warning, fixed.
- AI consent: accept and revoke return true only when stored in the same session; privacy rereads on account change; consent screen navigates/shows notice only in front.
- Brain card: error with Retry; Insights shares one brain read; one error when both reads fail.
- Round 835: exercise POST dedups by Idempotency-Step-Key.

CHECKED
Last full run (before 835, Go-only since): tsc 0; Jest 430 suites, 3,771 tests, 18 act warnings. Round 835: go vet and go test -race ./internal/gym pass. Not run: backend/tests/gym, other Go, simulator, Maestro, device.

FILES
src/lib/ai/consent.ts; src/lib/data/aiBrain.ts; src/app/{ai-consent,insights}.tsx; src/app/profile/privacy.tsx; src/components/ai/BrainProfileCard.tsx; backend/internal/gym/{gym,pg}.go; their tests; DECISIONS.md; OWNER_CHECKS_phase4.md 194, 195.

DECISIONS
- Queue resends unreadable 2xx on purpose; "any 2xx is saved" failed 23 tests and could lose data.
- Step key is separate: the app's Idempotency-Key is shared by all steps, so deduping on it drops exercises. Exercise id derives from session and key; no migration.
- Failed device write on withdrawal throws; switch stays off for that run.

GOTCHAS
Node 22; jest --ci, never -u; no git (read .git/HEAD). zsh does not split variables: use arrays. Render tests must mock LoadingSkeleton. useBrainProfile result is a BrainProfileCard prop.

NOT FIXED
- Withdrawal undone after restart if its device write failed, or A to B switch before the answer (from code, not reproduced).
- Notice says "Couldn't reach the server" when only the device write failed.
- Consent saved behind another screen leaves Allow ready.
- Duplicates: feedback sends; scan confirm without session.
- Insights briefly says "Lume is learning" during first load.
- No PHASE4_ROWS.md lines for 830, 832 or the later checkpoint.
- Earlier open items: loop/NOTES_phase4.md.

ISA
Item 10 ruling (not in OWNER_CHECKS), withdrawal rulings, queue.ts edit, backend deploy. Earlier: hosted migration 20261201000002, _layout.tsx/offline launch, Keychain check, Gemini key rotation, backend discard deploy, DECISIONS reviews.

NEXT
With Isa's OK, send a distinct step key per exercise and run backend/tests/gym; else bug hunts (0 of 10 clean, per earlier handover).