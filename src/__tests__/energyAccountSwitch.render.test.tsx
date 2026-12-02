// PHASE4_ROWS.md row 31: a mounted useEnergyBalance or useEnergyWeek (src/lib/data/energy.ts)
// drops what it holds when another account signs in, and reads again for that account. Real
// hooks and queue; @/lib/api is mocked at the module boundary.
import { useEnergyBalance, useEnergyWeek } from '@/lib/data/energy';
import { setQueueAccount } from '@/lib/offline/queue';

import { mountHook } from './helpers/useApiHarness';
import { act } from './render/helpers';

const mockRead = jest.fn();
jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  api: {
    energy: {
      getBalance: (...args: unknown[]) => mockRead(...args),
      getWeek: (...args: unknown[]) => mockRead(...args),
    },
  },
}));

const DATE = '2026-12-01';
const day = (caloriesIn: number) => ({
  date: DATE,
  calories_in: caloriesIn,
  calories_out_bmr: 1600,
  calories_out_exercise: 200,
  calories_out_total: 1800,
  net_balance: caloriesIn - 1800,
  target: 2000,
  variance: caloriesIn - 2000,
  status: 'deficit',
});
const week = (caloriesIn: number) => ({
  days: [day(caloriesIn)],
  weekly_average_in: caloriesIn,
  weekly_average_out: 1800,
  weekly_net: caloriesIn - 1800,
});

const useBalanceRead = () => {
  const { balance, loading } = useEnergyBalance(DATE);
  return { answer: balance, loading };
};
const useWeekRead = () => {
  const { week: answer, loading } = useEnergyWeek(DATE);
  return { answer, loading };
};

/** The next read stays on the wire until the returned function answers it. */
function hold() {
  let answer: (body: unknown) => void = () => undefined;
  mockRead.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
  return (body: unknown) =>
    act(async () => {
      answer(body);
      await new Promise((r) => setImmediate(r));
    });
}

const switchToB = () => act(() => setQueueAccount('user-b'));
/** Switches to B and returns the answer to B's held read. */
const directToB = async () => {
  const answerB = hold();
  await switchToB();
  return answerB;
};
// Signed out, the hook reads once more, and that read fails.
const signOutThenB = async () => {
  mockRead.mockRejectedValueOnce(new Error('signed out'));
  await act(() => setQueueAccount(null));
  return directToB();
};

beforeEach(async () => {
  mockRead.mockReset();
  await setQueueAccount('user-a');
});

describe.each([
  { name: 'useEnergyBalance', useRead: useBalanceRead, ofA: day(1500), ofA2: day(1200), ofB: day(900) },
  { name: 'useEnergyWeek', useRead: useWeekRead, ofA: week(1500), ofA2: week(1200), ofB: week(900) },
])('$name', ({ useRead, ofA, ofA2, ofB }) => {
  // A late answer is the read's body, or a promise of its failure, which the held read adopts.
  const lateAnswers = [
    { outcome: 'success', late: () => ofA },
    { outcome: 'failure', late: () => Promise.reject(new TypeError('Network request failed')) },
  ];

  test("A's values go at the switch, and B's read is shown", async () => {
    mockRead.mockResolvedValueOnce(ofA);
    const hook = await mountHook<undefined, ReturnType<typeof useRead>>(useRead, undefined);
    expect(hook.latest()).toEqual({ answer: ofA, loading: false });

    const answerB = hold();
    await switchToB();
    expect(hook.latest()).toEqual({ answer: null, loading: true });

    await answerB(ofB);
    expect(hook.latest()).toEqual({ answer: ofB, loading: false });
    expect(mockRead).toHaveBeenCalledTimes(2);
    hook.unmount();
  });

  test.each([
    { route: 'a direct switch', toB: directToB, ...lateAnswers[0] },
    { route: 'a direct switch', toB: directToB, ...lateAnswers[1] },
    { route: 'a sign out, then B signing in', toB: signOutThenB, ...lateAnswers[0] },
  ])("A's read ending in $outcome after $route is not shown", async ({ toB, late }) => {
    const answerA = hold();
    const hook = await mountHook<undefined, ReturnType<typeof useRead>>(useRead, undefined);

    const answerB = await toB();
    await answerA(late());
    expect(hook.latest()).toEqual({ answer: null, loading: true });

    await answerB(ofB);
    expect(hook.latest()).toEqual({ answer: ofB, loading: false });
    hook.unmount();
  });

  test.each(lateAnswers)("A's first read ending in $outcome after a switch to B and back changes nothing", async ({ late }) => {
    const answerA = hold();
    const hook = await mountHook<undefined, ReturnType<typeof useRead>>(useRead, undefined);

    const answerB = hold();
    await switchToB();
    const answerAgain = hold();
    await act(() => setQueueAccount('user-a'));

    await answerA(late());
    await answerB(ofB);
    expect(hook.latest()).toEqual({ answer: null, loading: true });

    await answerAgain(ofA2);
    expect(hook.latest()).toEqual({ answer: ofA2, loading: false });
    hook.unmount();
  });
});
