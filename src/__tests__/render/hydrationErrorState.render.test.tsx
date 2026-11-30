// A failed read is reported, not swallowed.
//
// useHydration used to catch every fetch error and keep `error: null` — "the
// mock-seeded store IS the offline experience". So a screen could not tell
// "here is your data" from "we never reached the server", and it rendered
// whatever the store already held as though it were current. That is how
// Summary showed a seeded 13-day streak, and it applied to EVERY caller.
//
// These mount the hooks themselves — no screen — across three of the five
// callers, and require an honest error plus the data being left alone.
import { resetAllStores } from '@/lib/auth/resetRegistry';
import { useDashboard, useFoodLog, useGym } from '@/lib/data';
import { useGymStore } from '@/lib/data/gymStore';
import { useFoodStore } from '@/lib/data/foodStore';
import { setQueueAccount } from '@/lib/offline/queue';
import { act, renderScreen, unmountAll } from './helpers';

const json = (data: unknown) => Promise.resolve({ ok: true, status: 200, json: async () => ({ data, error: null }) });
const STREAK = { current_streak: 7, longest_streak: 9, total_days: 9, last_gym_date: '2026-09-13', freeze_used: false, last_freeze_date: null };

// A failed GET is retried twice with backoff (api.ts: 300ms, then 900ms), so the
// chain takes over a second to settle. Wait for the condition, not a fixed tick.
const settleUntil = async (done: () => boolean, ms = 6000) => {
  const start = Date.now();
  while (Date.now() - start < ms) {
    await act(async () => {
      await new Promise((r) => setTimeout(r, 50));
    });
    if (done()) return;
  }
};
const offline = () => {
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn(() => Promise.reject(new TypeError('Network request failed')));
};
const online = () => {
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn((url: string) => {
    if (url.includes('/api/gym/streak')) return json(STREAK);
    if (url.includes('/api/profile')) return json({ id: 'u1', email: 'a@b.c', display_name: 'T', avatar_url: null });
    return json([]);
  });
};

type State = { isLoading: boolean; error: Error | null; refetch: () => void };
const capture = (useHook: () => { isLoading: boolean; error: Error | null; refetch: () => void }) => {
  const seen: State[] = [];
  function Probe() {
    const s = useHook();
    seen.push({ isLoading: s.isLoading, error: s.error, refetch: s.refetch });
    return null;
  }
  renderScreen(<Probe />);
  return seen;
};
const last = (seen: State[]) => seen[seen.length - 1];

beforeEach(() => {
  useGymStore.getState().reset();
  useFoodStore.getState().reset();
});

type Dashboard = ReturnType<typeof useDashboard>;
const foodRead = (d: Dashboard): State => ({ isLoading: d.foodLoading, error: d.foodError, refetch: d.refetchFood });
const gymRead = (d: Dashboard): State => ({ isLoading: d.gymLoading, error: d.gymError, refetch: d.refetchGym });

describe('a failed read surfaces an error, on every caller', () => {
  test.each([
    ['useGym', () => useGym()],
    ['useFoodLog', () => useFoodLog()],
    ['useDashboard (food)', () => foodRead(useDashboard())],
    ['useDashboard (gym)', () => gymRead(useDashboard())],
  ])('%s reports the failure instead of swallowing it', async (_name, useHook) => {
    offline();
    const seen = capture(useHook as () => { isLoading: boolean; error: Error | null; refetch: () => void });
    await settleUntil(() => !last(seen).isLoading);

    expect(last(seen).isLoading).toBe(false);
    expect(last(seen).error).toBeInstanceOf(Error); // was null forever
  });
});

test('a successful read reports no error', async () => {
  online();
  const seen = capture(() => useGym());
  await settleUntil(() => !last(seen).isLoading);
  expect(last(seen).error).toBeNull();
  expect(useGymStore.getState().streak.current).toBe(7);
});

test('the failure leaves the store alone — the screen decides what to show', async () => {
  // Whatever the device already had is still there; it is the screen's job to
  // label it, which is what LoadFailedNotice does.
  const before = useGymStore.getState().streak.current;
  offline();
  const seen = capture(() => useGym());
  await settleUntil(() => !last(seen).isLoading);
  expect(useGymStore.getState().streak.current).toBe(before);
});

test('retrying after a failure clears the error', async () => {
  offline();
  const seen = capture(() => useGym());
  await settleUntil(() => !last(seen).isLoading);
  expect(last(seen).error).toBeInstanceOf(Error);

  online();
  await act(async () => {
    last(seen).refetch();
  });
  await settleUntil(() => last(seen).error === null);
  expect(last(seen).error).toBeNull();
  expect(useGymStore.getState().streak.current).toBe(7);
});

describe('row 31, item 11: another account', () => {
  const streak = () => useGymStore.getState().streak.current;
  const tick = () =>
    act(async () => {
      await new Promise((r) => setTimeout(r, 20));
    });

  let finishHeld: (() => Promise<void>)[] = [];

  /** Requests from here on stay on the wire until they are answered with a streak of `days`. */
  function hold() {
    const onWire: ((days: number) => void)[] = [];
    const fetchMock = jest.fn(
      (url: string) =>
        new Promise((resolve) => {
          onWire.push((days) =>
            resolve(json(url.includes('/api/gym/streak') ? { ...STREAK, current_streak: days } : [])),
          );
        }),
    );
    (globalThis as unknown as { fetch: unknown }).fetch = fetchMock;
    const answer = async (days: number) => {
      onWire.splice(0).forEach((land) => land(days));
      await tick();
    };
    finishHeld.push(() => answer(0));
    return { fetchMock, answer };
  }

  async function openAsA(): Promise<State[]> {
    online();
    const seen = capture(() => useGym());
    await settleUntil(() => !last(seen).isLoading);
    expect(streak()).toBe(7);
    return seen;
  }

  beforeEach(() => setQueueAccount('user-a'));
  // A request left on the wire would keep Jest open until it times out.
  afterEach(async () => {
    unmountAll();
    for (const finish of finishHeld) await finish();
    finishHeld = [];
    await setQueueAccount(null);
  });

  test('a switch drops the data, shows loading and reads again', async () => {
    const seen = await openAsA();
    const ofB = hold();
    await act(() => setQueueAccount('user-b'));
    await tick();
    expect(streak()).not.toBe(7);
    expect(last(seen)).toMatchObject({ isLoading: true, error: null });
    expect(ofB.fetchMock).toHaveBeenCalled();

    await ofB.answer(3);
    expect(streak()).toBe(3);
    expect(last(seen)).toMatchObject({ isLoading: false, error: null });
  });

  test("a switch drops the last account's error", async () => {
    offline();
    const seen = capture(() => useGym());
    await settleUntil(() => !last(seen).isLoading);
    expect(last(seen).error).toBeInstanceOf(Error);

    hold();
    await act(() => setQueueAccount('user-b'));
    expect(last(seen)).toMatchObject({ isLoading: true, error: null });
  });

  test("a refetch of the last account's, answered late, shows nothing and ends no loading", async () => {
    const seen = await openAsA();
    const ofA = hold();
    act(() => last(seen).refetch());
    await tick();
    const ofB = hold();
    await act(() => setQueueAccount('user-b'));
    await tick();
    await ofA.answer(7);
    expect(streak()).not.toBe(7);
    expect(last(seen)).toMatchObject({ isLoading: true, error: null });

    await ofB.answer(3);
    expect([streak(), last(seen).isLoading]).toEqual([3, false]);
  });

  test('the sign-out purge reads nothing back; the sign-out itself reads again, signed out', async () => {
    const seen = await openAsA();
    const { fetchMock } = hold();
    await act(() => resetAllStores());
    await tick();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(streak()).not.toBe(7);

    await act(() => setQueueAccount(null));
    await tick();
    expect(fetchMock).toHaveBeenCalled();
    expect(last(seen)).toMatchObject({ isLoading: true, error: null });
    expect(streak()).not.toBe(7);
  });
});
