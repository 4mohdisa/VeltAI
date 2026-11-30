// useEnergyRange (src/lib/data/energyRange.ts), the real hook: two week reads
// seven days apart, merged into one oldest-first series. Covers what it returns
// for no data, a single day, a full fourteen-day range and a range with a
// missing day (no row is invented for it, and a day the server could not
// compute keeps its nulls), and the reads it does not show: late, wrong-shaped and
// failed ones. @/lib/api is mocked at the module boundary and the
// clock is pinned, so the two week end dates are known.
import TestRenderer from 'react-test-renderer';

import { useEnergyRange } from '@/lib/data/energyRange';
import { __resetForTests, closeQueueSession, setQueueAccount } from '@/lib/offline/queue';
import type { EnergyBalance, WeeklyEnergyBalance } from '@/lib/types';

import { mountHook, readHook } from './helpers/useApiHarness';

const mockGetWeek = jest.fn();
jest.mock('@/lib/api', () => ({
  api: { energy: { getWeek: (...args: unknown[]) => mockGetWeek(...args) } },
}));

const TODAY = '2026-01-20';
const WEEK_BEFORE = '2026-01-13';

// setImmediate stays real: the harness settles the hook's promises with it.
jest.useFakeTimers({ doNotFake: ['setImmediate'] }).setSystemTime(new Date(2026, 0, 20, 12, 0, 0));

const day = (date: string, overrides: Partial<EnergyBalance> = {}): EnergyBalance => ({
  date,
  calories_in: 1900,
  calories_out_bmr: 1500,
  calories_out_exercise: 200,
  calories_out_total: 1700,
  net_balance: 200,
  target: 2100,
  variance: null,
  status: 'surplus',
  ...overrides,
});

const weekly = (days: EnergyBalance[]): WeeklyEnergyBalance => ({
  days,
  weekly_average_in: 0,
  weekly_average_out: 0,
  weekly_net: 0,
});

/** `n` consecutive dates in January 2026, starting on the `from`th. */
const january = (from: number, n: number) =>
  Array.from({ length: n }, (_, i) => `2026-01-${String(from + i).padStart(2, '0')}`);

/** Answer each week read by its end date; an unlisted end date has no days. */
const serveWeeks = (byEnd: Record<string, EnergyBalance[]>) =>
  mockGetWeek.mockImplementation((end: string) => Promise.resolve(weekly(byEnd[end] ?? [])));

const settle = () => TestRenderer.act(async () => void (await new Promise((r) => setImmediate(r))));

const FAILED = { days: [], loading: false, isError: true };
const READING_AGAIN = { days: [], loading: true, isError: false };

beforeEach(async () => {
  mockGetWeek.mockReset();
  await __resetForTests();
  await setQueueAccount('user-a');
});

test('asks for the week ending today and the week ending seven days earlier', async () => {
  serveWeeks({});
  await readHook(useEnergyRange);
  expect(mockGetWeek.mock.calls.map(([end]) => end).sort()).toEqual([WEEK_BEFORE, TODAY]);
});

test('no data: an empty series, not an error', async () => {
  serveWeeks({});
  expect(await readHook(useEnergyRange)).toMatchObject({ days: [], loading: false, isError: false });
});

test('a single day: exactly that one day', async () => {
  const only = day(TODAY);
  serveWeeks({ [TODAY]: [only] });
  expect(await readHook(useEnergyRange)).toMatchObject({ days: [only], loading: false, isError: false });
});

test('a normal range: fourteen days oldest first, the fresher read winning a shared date', async () => {
  const earlier = january(7, 7).map((d) => day(d, { calories_in: 1000 }));
  const recent = january(14, 7).map((d) => day(d, { calories_in: 2000 }));
  // The week-before read also returns the 14th; the recent read is fresher.
  const stale = day('2026-01-14', { calories_in: 1 });
  serveWeeks({ [WEEK_BEFORE]: [...earlier, stale], [TODAY]: recent });

  const range = await readHook(useEnergyRange);
  expect(range?.days.map((d) => d.date)).toEqual(january(7, 14));
  expect(range?.days.find((d) => d.date === '2026-01-14')?.calories_in).toBe(2000);
  expect(range?.isError).toBe(false);
});

test('a missing day: no row is invented for it, and a day without a burn keeps its nulls', async () => {
  const recent = january(14, 7)
    .filter((d) => d !== '2026-01-17')
    .map((d) => (d === '2026-01-18' ? day(d, { calories_out_total: null, net_balance: null }) : day(d)));
  serveWeeks({ [WEEK_BEFORE]: january(7, 7).map((d) => day(d)), [TODAY]: recent });

  const range = await readHook(useEnergyRange);
  const dates = range?.days.map((d) => d.date) ?? [];
  expect(dates).toHaveLength(13);
  expect(dates).not.toContain('2026-01-17');
  expect(dates).toEqual([...dates].sort());
  expect(range?.days.find((d) => d.date === '2026-01-18')).toMatchObject({ calories_out_total: null, net_balance: null });
});

/** Mount with both week reads held; `answer` settles the one for an end date. The reads that
 *  follow a `leaveBy` get no answer. */
async function mountHeld() {
  const held: Record<string, (week: WeeklyEnergyBalance) => void> = {};
  mockGetWeek.mockImplementation((end: string) => new Promise((resolve) => (held[end] = resolve)));
  const hook = await mountHook(() => useEnergyRange(), undefined);
  return {
    hook,
    answer: (end: string) => {
      held[end](weekly([day(end)]));
      return settle();
    },
    leaveBy: (leave: () => Promise<void>) => {
      mockGetWeek.mockImplementation(() => new Promise(() => undefined));
      return TestRenderer.act(leave);
    },
  };
}

describe.each([
  ['sign out', closeQueueSession],
  ['account switch', () => setQueueAccount('user-b')],
])('a late answer, after a %s', (_label, leave) => {
  test('is dropped', async () => {
    const { hook, answer, leaveBy } = await mountHeld();
    await leaveBy(leave);
    await answer(TODAY);
    await answer(WEEK_BEFORE);
    expect(hook.latest()).toMatchObject(READING_AGAIN);
    hook.unmount();
  });

  test.each([
    [TODAY, WEEK_BEFORE],
    [WEEK_BEFORE, TODAY],
  ])('drops the week ending %s that was answered before it too', async (before, after) => {
    const { hook, answer, leaveBy } = await mountHeld();
    await answer(before);
    await leaveBy(leave);
    await answer(after);
    expect(hook.latest()).toMatchObject(READING_AGAIN);
    hook.unmount();
  });

  test('leaves no error shown before it', async () => {
    mockGetWeek.mockRejectedValue(new Error('network request failed'));
    const hook = await mountHook(() => useEnergyRange(), undefined);
    expect(hook.latest()).toMatchObject(FAILED);
    mockGetWeek.mockImplementation(() => new Promise(() => undefined));
    await TestRenderer.act(leave);
    expect(hook.latest()).toMatchObject(READING_AGAIN);
    hook.unmount();
  });

  test('is dropped, with the days shown before it, when it is a refetch', async () => {
    const { hook, answer, leaveBy } = await mountHeld();
    await answer(TODAY);
    await answer(WEEK_BEFORE);
    TestRenderer.act(() => hook.latest()?.refetch());
    await leaveBy(leave);
    await answer(TODAY);
    await answer(WEEK_BEFORE);
    expect(hook.latest()).toMatchObject(READING_AGAIN);
    hook.unmount();
  });
});

test('shows both weeks answered in the same account', async () => {
  const { hook, answer } = await mountHeld();
  await setQueueAccount('user-a');
  await answer(WEEK_BEFORE);
  await answer(TODAY);
  expect(hook.latest()).toMatchObject({ days: [day(WEEK_BEFORE), day(TODAY)], loading: false, isError: false });
  hook.unmount();
});

const WRONG_SHAPES: [string, unknown][] = [
  ['null', null],
  ['a list', [day(TODAY)]],
  ['no days field', {}],
  ['days that are null', { days: null }],
  ['text days', { days: [TODAY] }],
  ['a day with no date', { days: [{ ...day(TODAY), date: undefined }] }],
  ['an intake that is text', { days: [day(WEEK_BEFORE), { ...day(TODAY), calories_in: '1900' }] }],
  ['a day with no exercise burn', { days: [{ ...day(TODAY), calories_out_exercise: null }] }],
  ['a resting burn that is text', { days: [{ ...day(TODAY), calories_out_bmr: '1500' }] }],
  ['a burn that is text', { days: [{ ...day(TODAY), calories_out_total: '1700' }] }],
  ['a net that is text', { days: [{ ...day(TODAY), net_balance: '200' }] }],
  ['a target that is text', { days: [{ ...day(TODAY), target: '2100' }] }],
];

test.each(WRONG_SHAPES)('rejects %s: an error, not an empty series', async (_label, answer) => {
  mockGetWeek.mockResolvedValue(answer);
  expect(await readHook(useEnergyRange)).toMatchObject(FAILED);
});

test('accepts a day with every nullable value null', async () => {
  const bare = day(TODAY, {
    calories_out_bmr: null,
    calories_out_total: null,
    net_balance: null,
    target: null,
    status: 'no_target',
  });
  serveWeeks({ [TODAY]: [bare] });
  expect(await readHook(useEnergyRange)).toMatchObject({ days: [bare], loading: false, isError: false });
});

test('a network failure: an error, not an empty series', async () => {
  mockGetWeek.mockRejectedValue(new Error('network request failed'));
  expect(await readHook(useEnergyRange)).toMatchObject(FAILED);
});

describe.each<[string, () => Promise<unknown>]>([
  ['wrong-shaped', () => Promise.resolve({})],
  ['failed', () => Promise.reject(new Error('network request failed'))],
])('one week %s', (_label, fail) => {
  test.each([
    [TODAY, WEEK_BEFORE],
    [WEEK_BEFORE, TODAY],
  ])('the one ending %s: the other week is shown', async (bad, good) => {
    mockGetWeek.mockImplementation((end: string) => (end === bad ? fail() : Promise.resolve(weekly([day(good)]))));
    expect(await readHook(useEnergyRange)).toMatchObject({ days: [day(good)], loading: false, isError: false });
  });

  test.each([TODAY, WEEK_BEFORE])('the one ending %s, the other without days: an error', async (bad) => {
    mockGetWeek.mockImplementation((end: string) => (end === bad ? fail() : Promise.resolve(weekly([]))));
    expect(await readHook(useEnergyRange)).toMatchObject(FAILED);
  });
});
