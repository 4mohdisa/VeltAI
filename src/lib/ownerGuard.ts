// One run at a time per owner (an account or a session). A second tap for the same owner
// is refused while the first runs, even in the same frame, and another owner can start
// at once. Only the run that set the mark clears it, so a run left over from an earlier
// owner never frees a later one. `isCurrent` tells the run whether its owner is still the
// current one, for the check after each await before any toast or share sheet.
export type GuardedRun = (isCurrent: () => boolean) => Promise<void>;

export function ownerGuard<K>(current: () => K): (owner: K, run: GuardedRun) => Promise<void> {
  let runningFor: { owner: K } | null = null;
  return async (owner, run) => {
    if (runningFor?.owner === owner) return;
    const mark = { owner };
    runningFor = mark;
    try {
      await run(() => current() === owner);
    } finally {
      if (runningFor === mark) runningFor = null;
    }
  };
}
