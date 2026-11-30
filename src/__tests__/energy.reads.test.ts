// PHASE4_ROWS.md row 31: useEnergyBalance and useEnergyWeek (src/lib/data/energy.ts) give only
// an answer to the account signed in, in the shape the cards read; any other is a failed read,
// null once loading ends. Mounts the real hooks through the shared harness and mocks @/lib/api
// at the module boundary.
import TestRenderer from 'react-test-renderer';

import { useEnergyBalance, useEnergyWeek } from '@/lib/data/energy';
import { __resetForTests, closeQueueSession, setQueueAccount } from '@/lib/offline/queue';

import { mountHook, readHook } from './helpers/useApiHarness';

const mockRead = jest.fn();
jest.mock('@/lib/api', () => ({
  api: {
    energy: {
      getBalance: (...args: unknown[]) => mockRead(...args),
      getWeek: (...args: unknown[]) => mockRead(...args),
    },
  },
}));

const TODAY = '2026-12-01';
const DAY = {
  date: TODAY,
  calories_in: 1500,
  calories_out_bmr: 1600,
  calories_out_exercise: 200,
  calories_out_total: 1800,
  net_balance: -300,
  target: 2000,
  variance: -500,
  status: 'deficit',
};
const BARE_DAY = {
  ...DAY,
  calories_out_bmr: null,
  calories_out_total: null,
  net_balance: null,
  target: null,
  variance: null,
  status: 'no_target',
};
const week = (days: unknown) => ({ days, weekly_average_in: 1500, weekly_average_out: 1800, weekly_net: -300 });

type Read = { answer: unknown; loading: boolean; refetch: () => void };
const useBalanceRead = (): Read => {
  const { balance, ...read } = useEnergyBalance(TODAY);
  return { answer: balance, ...read };
};
const useWeekRead = (): Read => {
  const { week: answer, ...read } = useEnergyWeek(TODAY);
  return { answer, ...read };
};

const settle = () => TestRenderer.act(async () => void (await new Promise((r) => setImmediate(r))));
const FAILED = { answer: null, loading: false };

beforeEach(async () => {
  mockRead.mockReset();
  await __resetForTests();
  await setQueueAccount('user-a');
});

const badDays: [string, unknown][] = [
  ['null', null],
  ['text', TODAY],
  ['a list', [DAY]],
  ['an empty object', {}],
  ['a day with no date', { ...DAY, date: undefined }],
  ['an intake that is text', { ...DAY, calories_in: '1500' }],
  ['a day with no exercise burn', { ...DAY, calories_out_exercise: null }],
  ['a resting burn that is text', { ...DAY, calories_out_bmr: '1600' }],
  ['a burn that is text', { ...DAY, calories_out_total: '1800' }],
  ['a net that is text', { ...DAY, net_balance: '-300' }],
  ['a target that is text', { ...DAY, target: '2000' }],
];

describe.each([
  {
    name: 'useEnergyBalance',
    useRead: useBalanceRead,
    good: [DAY, BARE_DAY],
    bad: badDays,
  },
  {
    name: 'useEnergyWeek',
    useRead: useWeekRead,
    good: [week([DAY, BARE_DAY]), week([])],
    bad: [
      ['null', null],
      ['a list', [week([DAY])]],
      ['no days field', {}],
      ['days that are null', week(null)],
      ...badDays.map(([label, day]): [string, unknown] => [`a good day and then ${label}`, week([DAY, day])]),
    ] as [string, unknown][],
  },
])('$name', ({ useRead, good, bad }) => {
  function hold() {
    let answer: (body: unknown) => void = () => undefined;
    mockRead.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
    return (body: unknown) => {
      answer(body);
      return settle();
    };
  }

  describe.each([
    ['sign out', closeQueueSession],
    ['switch of account', () => setQueueAccount('user-b')],
  ])('a late answer, after a %s', (_label, leave) => {
    test('is dropped', async () => {
      const answer = hold();
      const hook = await mountHook(useRead, undefined);
      await TestRenderer.act(leave);
      await answer(good[0]);
      expect(hook.latest()).toMatchObject(FAILED);
      hook.unmount();
    });

    test('is dropped when it is a refetch, with what was shown before it', async () => {
      mockRead.mockResolvedValueOnce(good[0]);
      const hook = await mountHook(useRead, undefined);
      expect(hook.latest()).toMatchObject({ answer: good[0], loading: false });
      const answer = hold();
      TestRenderer.act(() => hook.latest()?.refetch());
      await TestRenderer.act(leave);
      await answer(good[0]);
      expect(hook.latest()).toMatchObject(FAILED);
      hook.unmount();
    });
  });

  test('shows a read answered in the same account', async () => {
    const answer = hold();
    const hook = await mountHook(useRead, undefined);
    await setQueueAccount('user-a');
    await answer(good[0]);
    expect(hook.latest()).toMatchObject({ answer: good[0], loading: false });
    hook.unmount();
  });

  test('shows every answer of the right shape', async () => {
    for (const body of good) {
      mockRead.mockResolvedValueOnce(body);
      expect(await readHook(useRead)).toMatchObject({ answer: body, loading: false });
    }
  });

  test.each(bad)('rejects %s, as a failed read', async (_label, body) => {
    mockRead.mockResolvedValueOnce(body);
    expect(await readHook(useRead)).toMatchObject(FAILED);
  });

  test('a network failure is a failed read', async () => {
    mockRead.mockRejectedValueOnce(new Error('network request failed'));
    expect(await readHook(useRead)).toMatchObject(FAILED);
  });
});
