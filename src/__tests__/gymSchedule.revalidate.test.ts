// revalidate (src/lib/data/gymSchedule.ts) — a silent background re-read for
// useToday that must never flip `loading`, unlike refetch. Executes the real
// hook through a minimal harness component, mocking @/lib/api at the module
// boundary the same way todayCard.render.test.tsx does.
import { createElement } from 'react';
import TestRenderer from 'react-test-renderer';

import { useApi, useToday } from '@/lib/data/gymSchedule';
import { __resetForTests, closeQueueSession, setQueueAccount } from '@/lib/offline/queue';

import { mountHook } from './helpers/useApiHarness';

// This file runs under the plain-node Jest project (no jest-expo preset), which
// never sets this flag, so React's act() warns that updates aren't wrapped —
// even though every one of them below is. Declaring it is the standard fix.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const mockGetToday = jest.fn();
jest.mock('@/lib/api', () => ({
  api: { gym: { getToday: (...args: unknown[]) => mockGetToday(...args) } },
}));

const WORKOUT = {
  day_of_week: 2,
  day_name: 'Tuesday',
  is_rest_day: false,
  template: null,
  exercises: [],
  already_checked_in: false,
  session_id: null,
};
const REVALIDATED = { ...WORKOUT, already_checked_in: true, session_id: 's1' };

type TodayState = ReturnType<typeof useToday>;

function Harness({ onState }: { onState: (s: TodayState) => void }) {
  onState(useToday());
  return null;
}

const settle = async () => {
  await TestRenderer.act(async () => {
    await new Promise((r) => setImmediate(r));
  });
};

test('revalidate updates data and never sets loading true', async () => {
  mockGetToday.mockResolvedValueOnce(WORKOUT).mockResolvedValueOnce(REVALIDATED);
  const loadingSeen: boolean[] = [];
  let latest: TodayState | undefined;
  const onState = (s: TodayState) => {
    loadingSeen.push(s.loading);
    latest = s;
  };

  let tree: TestRenderer.ReactTestRenderer;
  TestRenderer.act(() => {
    tree = TestRenderer.create(createElement(Harness, { onState }));
  });
  await settle();

  expect(latest?.today).toEqual(WORKOUT);
  loadingSeen.length = 0; // only the revalidate call matters from here

  TestRenderer.act(() => {
    latest?.revalidate();
  });
  await settle();

  expect(latest?.today).toEqual(REVALIDATED);
  expect(loadingSeen).not.toContain(true);

  TestRenderer.act(() => {
    tree.unmount();
  });
});

// isError: a failed read must be told apart from a real empty result, which
// the fallback alone cannot do (EMPTY_STATES_AUDIT.md, gym screens on error).
type ApiState = ReturnType<typeof useApi<string[]>>;

function ApiHarness({ fetcher, onState }: { fetcher: () => Promise<string[]>; onState: (s: ApiState) => void }) {
  onState(useApi(fetcher, []));
  return null;
}

// Mounts useApi and waits for the first read; current() is the latest state.
const mountApi = async (fetcher: () => Promise<string[]>) => {
  let latest: ApiState | undefined;
  let tree: TestRenderer.ReactTestRenderer;
  TestRenderer.act(() => {
    tree = TestRenderer.create(createElement(ApiHarness, { fetcher, onState: (s) => (latest = s) }));
  });
  await settle();
  return {
    current: () => latest,
    unmount: () =>
      TestRenderer.act(() => {
        tree.unmount();
      }),
  };
};

const readOnce = async (fetcher: () => Promise<string[]>): Promise<ApiState | undefined> => {
  const api = await mountApi(fetcher);
  api.unmount();
  return api.current();
};

const NETWORK_DOWN = new TypeError('Network request failed');

test('useApi reports isError when the request fails', async () => {
  const state = await readOnce(() => Promise.reject(NETWORK_DOWN));
  expect(state).toMatchObject({ data: [], loading: false, isError: true });
});

test('useApi reports no error when the request succeeds', async () => {
  const state = await readOnce(() => Promise.resolve(['Back Squat']));
  expect(state).toMatchObject({ data: ['Back Squat'], loading: false, isError: false });
});

test('useApi reports isError and falls back after a failed refetch', async () => {
  const fetcher = jest.fn<Promise<string[]>, []>().mockResolvedValueOnce(['Back Squat']).mockRejectedValueOnce(NETWORK_DOWN);
  const api = await mountApi(fetcher);
  expect(api.current()).toMatchObject({ data: ['Back Squat'], isError: false });

  TestRenderer.act(() => api.current()?.refetch());
  await settle();

  expect(api.current()).toMatchObject({ data: [], loading: false, isError: true });
  api.unmount();
});

test('useApi clears isError when a refetch succeeds after a failed load', async () => {
  const fetcher = jest.fn<Promise<string[]>, []>().mockRejectedValueOnce(NETWORK_DOWN).mockResolvedValueOnce(['Back Squat']);
  const api = await mountApi(fetcher);
  expect(api.current()).toMatchObject({ data: [], isError: true });

  TestRenderer.act(() => api.current()?.refetch());
  await settle();

  expect(api.current()).toMatchObject({ data: ['Back Squat'], loading: false, isError: false });
  api.unmount();
});

// Round 1515: a background read that fails must not swap a loaded list for the error notice.
test('useApi keeps the loaded data, with no error, after a failed revalidate', async () => {
  const fetcher = jest.fn<Promise<string[]>, []>().mockResolvedValueOnce(['Back Squat']).mockRejectedValueOnce(NETWORK_DOWN);
  const api = await mountApi(fetcher);
  expect(api.current()).toMatchObject({ data: ['Back Squat'], isError: false });

  TestRenderer.act(() => api.current()?.revalidate());
  await settle();

  expect(api.current()).toMatchObject({ data: ['Back Squat'], loading: false, isError: false });
  api.unmount();
});

test('useApi still shows the error of a failed first load after a failed revalidate', async () => {
  const fetcher = jest.fn<Promise<string[]>, []>().mockRejectedValue(NETWORK_DOWN);
  const api = await mountApi(fetcher);
  expect(api.current()).toMatchObject({ data: [], isError: true });

  TestRenderer.act(() => api.current()?.revalidate());
  await settle();

  expect(api.current()).toMatchObject({ data: [], loading: false, isError: true });
  api.unmount();
});

test('useApi shows loading with the previous data while an input change re-fetches', async () => {
  let resolveSquat: (rows: string[]) => void = () => undefined;
  const fetcher = jest
    .fn<Promise<string[]>, [string]>()
    .mockResolvedValueOnce(['Bench press'])
    .mockReturnValueOnce(new Promise((resolve) => (resolveSquat = resolve)));
  const useRows = (query: string) => useApi(() => fetcher(query), [], [query]);

  const hook = await mountHook(useRows, 'bench');
  expect(hook.latest()).toMatchObject({ data: ['Bench press'], loading: false });

  await hook.rerender('squat');
  expect(fetcher).toHaveBeenLastCalledWith('squat');
  expect(hook.latest()).toMatchObject({ data: ['Bench press'], loading: true, isError: false });

  resolveSquat(['Back Squat']);
  await settle();
  expect(hook.latest()).toMatchObject({ data: ['Back Squat'], loading: false, isError: false });
  hook.unmount();
});

test('useApi keeps revalidate stable across a re-render and revalidates with the latest fetcher', async () => {
  const fetcher = jest.fn<Promise<string[]>, [string]>((query) => Promise.resolve([query]));
  const useRows = (query: string) => useApi(() => fetcher(query), []);

  const hook = await mountHook(useRows, 'bench');
  const firstRevalidate = hook.latest()?.revalidate;

  await hook.rerender('squat');
  expect(hook.latest()?.revalidate).toBe(firstRevalidate);
  expect(hook.latest()).toMatchObject({ data: ['bench'], loading: false });

  TestRenderer.act(() => hook.latest()?.revalidate());
  await settle();
  expect(fetcher).toHaveBeenLastCalledWith('squat');
  expect(hook.latest()).toMatchObject({ data: ['squat'], loading: false, isError: false });
  hook.unmount();
});

// PHASE4_ROWS.md row 31: a read answered after its user left is not shown.
describe('a read still out when its user leaves', () => {
  const LEAVE: [string, () => Promise<void>][] = [
    ['signs out', closeQueueSession],
    ['is replaced by another account', () => setQueueAccount('user-b')],
  ];
  const held = <T>() => {
    let resolve: (answer: T) => void = () => undefined;
    let reject: (e: Error) => void = () => undefined;
    const answer = new Promise<T>((res, rej) => ([resolve, reject] = [res, rej]));
    return { answer, resolve, reject };
  };

  beforeEach(async () => {
    await __resetForTests();
    await setQueueAccount('user-a');
  });

  // How a held revalidate ends, once its user has left.
  const LATE: [string, (read: ReturnType<typeof held<string[]>>) => void][] = [
    ['answer', (read) => read.resolve(['Deadlift'])],
    ['failure', (read) => read.reject(NETWORK_DOWN)],
  ];

  // The read that follows the change gets no answer.
  const UNANSWERED = new Promise<string[]>(() => undefined);
  const READING_AGAIN = { data: [], loading: true, isError: false };

  test.each(LEAVE)('useApi drops the answer when the user %s, and reads again', async (_label, leave) => {
    const read = held<string[]>();
    const api = await mountApi(jest.fn().mockReturnValueOnce(read.answer).mockReturnValueOnce(UNANSWERED));
    await TestRenderer.act(leave);
    read.resolve(['Back Squat']);
    await settle();
    expect(api.current()).toMatchObject(READING_AGAIN);
    api.unmount();
  });

  test.each(LEAVE)('useApi drops the failure when the user %s, and reads again', async (_label, leave) => {
    const read = held<string[]>();
    const api = await mountApi(jest.fn().mockReturnValueOnce(read.answer).mockReturnValueOnce(UNANSWERED));
    await TestRenderer.act(leave);
    read.reject(NETWORK_DOWN);
    await settle();
    expect(api.current()).toMatchObject(READING_AGAIN);
    api.unmount();
  });

  test.each(LEAVE)('useApi drops the error on screen when the user %s', async (_label, leave) => {
    const api = await mountApi(jest.fn().mockRejectedValueOnce(NETWORK_DOWN).mockReturnValueOnce(UNANSWERED));
    expect(api.current()).toMatchObject({ data: [], loading: false, isError: true });
    await TestRenderer.act(leave);
    expect(api.current()).toMatchObject(READING_AGAIN);
    api.unmount();
  });

  test.each(LEAVE)('revalidate drops the answer, and what was on screen, when the user %s', async (_label, leave) => {
    const read = held<string[]>();
    const fetcher = jest
      .fn<Promise<string[]>, []>()
      .mockResolvedValueOnce(['Back Squat'])
      .mockReturnValueOnce(read.answer)
      .mockReturnValueOnce(UNANSWERED);
    const api = await mountApi(fetcher);
    TestRenderer.act(() => api.current()?.revalidate());
    await TestRenderer.act(leave);
    read.resolve(['Deadlift']);
    await settle();
    expect(api.current()).toMatchObject(READING_AGAIN);
    api.unmount();
  });

  test.each(LATE)("a late %s of revalidate changes nothing over the next account's data", async (_label, end) => {
    const read = held<string[]>();
    const fetcher = jest
      .fn<Promise<string[]>, []>()
      .mockResolvedValueOnce(['Back Squat'])
      .mockReturnValueOnce(read.answer)
      .mockResolvedValueOnce(['Row']);
    const api = await mountApi(fetcher);
    TestRenderer.act(() => api.current()?.revalidate());
    await TestRenderer.act(() => setQueueAccount('user-b'));
    expect(api.current()).toMatchObject({ data: ['Row'], loading: false, isError: false });
    end(read);
    await settle();
    expect(api.current()).toMatchObject({ data: ['Row'], loading: false, isError: false });
    api.unmount();
  });

  test.each(LATE)('a late %s of revalidate changes nothing once A is back after B', async (_label, end) => {
    const read = held<string[]>();
    const fetcher = jest
      .fn<Promise<string[]>, []>()
      .mockResolvedValueOnce(['Back Squat'])
      .mockReturnValueOnce(read.answer)
      .mockResolvedValueOnce(['Row'])
      .mockResolvedValueOnce(['Bench press']);
    const api = await mountApi(fetcher);
    TestRenderer.act(() => api.current()?.revalidate());
    await TestRenderer.act(() => setQueueAccount('user-b'));
    await TestRenderer.act(() => setQueueAccount('user-a'));
    expect(api.current()).toMatchObject({ data: ['Bench press'], loading: false, isError: false });
    end(read);
    await settle();
    expect(api.current()).toMatchObject({ data: ['Bench press'], loading: false, isError: false });
    api.unmount();
  });

  test('the next read, as the account now signed in, is shown', async () => {
    const read = held<string[]>();
    const fetcher = jest.fn<Promise<string[]>, []>().mockReturnValueOnce(read.answer).mockResolvedValueOnce(['Row']);
    const api = await mountApi(fetcher);
    await TestRenderer.act(() => setQueueAccount('user-b'));
    read.resolve(['Back Squat']);
    await settle();
    expect(api.current()).toMatchObject({ data: ['Row'], loading: false, isError: false });
    api.unmount();
  });

  test('a read answered in the same account is shown', async () => {
    const read = held<string[]>();
    const api = await mountApi(() => read.answer);
    await setQueueAccount('user-a');
    read.resolve(['Back Squat']);
    await settle();
    expect(api.current()).toMatchObject({ data: ['Back Squat'], loading: false, isError: false });
    api.unmount();
  });
});

// A wrong shape is a failed read; from round 1515 a failed background read keeps what was loaded.
test('revalidate rejects an answer of the wrong shape and keeps the loaded day', async () => {
  mockGetToday.mockResolvedValueOnce(WORKOUT).mockResolvedValueOnce([WORKOUT]);
  const hook = await mountHook(useToday, undefined);
  expect(hook.latest()?.today).toEqual(WORKOUT);
  TestRenderer.act(() => hook.latest()?.revalidate());
  await settle();
  expect(hook.latest()).toMatchObject({ today: WORKOUT, loading: false, isError: false });
  hook.unmount();
});
