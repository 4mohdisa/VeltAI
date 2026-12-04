// ownerGuard (src/lib/ownerGuard.ts): one run at a time per owner, the mark cleared only
// by the run that set it, and isCurrent false once the owner has changed.
import { ownerGuard } from '@/lib/ownerGuard';

/** A run that stays open until `finish` is called. */
function openRun() {
  let finish: () => void = () => undefined;
  const done = new Promise<void>((r) => (finish = r));
  const run = jest.fn((_isCurrent: () => boolean) => done);
  return { run, finish };
}

test('a second run for the same owner is refused while the first is open', async () => {
  const guard = ownerGuard(() => 'a');
  const first = openRun();
  const second = jest.fn(async () => undefined);
  const started = guard('a', first.run);
  await guard('a', second);
  expect(second).not.toHaveBeenCalled();
  first.finish();
  await started;
  await guard('a', second);
  expect(second).toHaveBeenCalledTimes(1);
});

test('another owner can run while one is open', async () => {
  const guard = ownerGuard(() => 'b');
  const first = openRun();
  const started = guard('a', first.run);
  const other = jest.fn(async () => undefined);
  await guard('b', other);
  expect(other).toHaveBeenCalledTimes(1);
  first.finish();
  await started;
});

test("a run left over from an earlier owner does not clear a later owner's mark", async () => {
  const guard = ownerGuard(() => 'b');
  const earlier = openRun();
  const later = openRun();
  const startedA = guard('a', earlier.run);
  const startedB = guard('b', later.run);
  earlier.finish();
  await startedA;
  const again = jest.fn(async () => undefined);
  await guard('b', again);
  expect(again).not.toHaveBeenCalled();
  later.finish();
  await startedB;
});

test('isCurrent is true until the current owner changes', async () => {
  let owner = 'a';
  const guard = ownerGuard(() => owner);
  const seen: boolean[] = [];
  await guard('a', async (isCurrent) => {
    seen.push(isCurrent());
    owner = 'b';
    seen.push(isCurrent());
  });
  expect(seen).toEqual([true, false]);
});

test('a run that throws still clears its mark', async () => {
  const guard = ownerGuard(() => 'a');
  await expect(guard('a', async () => Promise.reject(new Error('boom')))).rejects.toThrow('boom');
  const next = jest.fn(async () => undefined);
  await guard('a', next);
  expect(next).toHaveBeenCalledTimes(1);
});
