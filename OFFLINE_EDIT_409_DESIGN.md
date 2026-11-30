# Edit then 409 design (round 727)

## Cause

Lines are in `src/lib/data/mutations.ts`.

1. Edit A goes out on v1 (471, 473). The server saves it as v2; the answer is lost.
2. 507 queues A, still on v1.
3. Edit B amends that entry to A+B (522). 471 prefers the queued v1.
4. 473 sends A+B on v1. `xmin` is v2, so `UpdateLog` answers 409 (`backend/internal/food/pg.go:143`), without the row.
5. 492 calls `alreadySaved`, which wants every field of A+B in the row (458). It holds only A: false.
6. 494 drops the queue entry and 496 shows the error. **The edit is only held in memory now, so a restart loses it.**

## Options

1. **Remember tries, recognise our own row, rebase.** App only.
2. **Send the latest known version.** May overwrite another device's change (`foodOfflineEdit.test.ts:116` forbids it).
3. **Server edit key on the row.** Exact, but needs a migration and a deploy.
4. **Send no version.** Blind overwrite.

## Chosen: 1

Smallest, no deploy; any doubt stays a conflict.

- Before each send, record what the row should be if that try lands: the whole shown row (name, quantity, macros, meal, day) so another device's change to another field never passes as ours.
- Keep unanswered tries on the queue entry (`tries`), deduplicated.
- On 409, GET the row. All of the edit there: saved. Row equals a try: `addOwnEdit(v1, v2)`, set the row's and entry's version to v2, clear `tries` (so a second 409 is real), resend. No match: conflict.
- GET unanswered: keep the edit queued.

## Build files

- `queue.ts`: `tries`, through `enqueue`, `keepWrite` and one setter.
- `mutations.ts`: `sendHeldEdits`, `alreadySaved`.
- Tests: `foodOfflineEdit.test.ts` (lost, lost twice, restart, other device, GET unanswered, sign out), `queueFaultProperties.test.ts` (a lost answer alone no longer excuses a 409).
- `KNOWN_ISSUES.md`.

## Risks

- **Lost edit:** fewer than today. Rounding, or a row not loaded after a restart, may mean no match.
- **Duplicate write:** a PATCH repeats values and the resend carries v2. Its learning hooks may run twice.
- **Queue size:** about 200 bytes a try (estimate).
- **Keychain:** a refused write leaves tries in memory. A kill during an unqueued first send still loses the edit.
- **Not covered:** a first try answered by an unreadable 2xx or a late 5xx is not queued, so its next edit can still conflict.
