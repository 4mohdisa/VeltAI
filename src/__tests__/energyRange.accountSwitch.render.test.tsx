// PHASE4_ROWS.md row 31, item 11: a mounted useEnergyRange (src/lib/data/energyRange.ts) drops
// the days it holds when another account signs in, and reads again for that account. Real hook
// and queue; @/lib/api is mocked at the module boundary.
import { useEnergyRange } from '@/lib/data/energyRange';
import { setQueueAccount } from '@/lib/offline/queue';
import type { EnergyBalance, WeeklyEnergyBalance } from '@/lib/types';

import { mountHook, type MountedHook } from './helpers/useApiHarness';
import { act } from './render/helpers';

const mockGetWeek = jest.fn();
jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  api: { energy: { getWeek: (...args: unknown[]) => mockGetWeek(...args) } },
}));

const END = '2026-12-01';

const day = (date: string, caloriesIn: number): EnergyBalance => ({
  date,
  calories_in: caloriesIn,
  calories_out_bmr: 1600,
  calories_out_exercise: 200,
  calories_out_total: 1800,
  net_balance: caloriesIn - 1800,
  target: 2000,
  variance: caloriesIn - 2000,
  status: 'deficit',
});

/** The range of both weeks, each with its last day. */
const range = (caloriesIn: number) => [day('2026-11-24', caloriesIn), day(END, caloriesIn)];
const OF_A = range(1500);
const OF_B = range(900);

/** The reads from here on stay on the wire until the returned function answers them, each
 *  week with its own day. */
function hold() {
  const onWire: ((days: EnergyBalance[]) => void)[] = [];
  mockGetWeek.mockImplementation(
    (end: string) =>
      new Promise<WeeklyEnergyBalance>((resolve) => {
        onWire.push((days) =>
          resolve({ days: days.filter((d) => d.date === end), weekly_average_in: 0, weekly_average_out: 0, weekly_net: 0 }),
        );
      }),
  );
  return (days: EnergyBalance[]) =>
    act(async () => {
      onWire.forEach((answer) => answer(days));
      await new Promise((r) => setImmediate(r));
    });
}

const switchToB = () => act(() => setQueueAccount('user-b'));

let hook: MountedHook<string, ReturnType<typeof useEnergyRange>>;
const mount = async () => {
  hook = await mountHook(useEnergyRange, END);
};

beforeEach(async () => {
  mockGetWeek.mockReset();
  await setQueueAccount('user-a');
});

afterEach(() => hook.unmount());

test("A's values go at the switch, and B's read is shown", async () => {
  const answerA = hold();
  await mount();
  await answerA(OF_A);
  expect(hook.latest()).toMatchObject({ days: OF_A, loading: false, isError: false });

  const answerB = hold();
  await switchToB();
  expect(hook.latest()).toMatchObject({ days: [], loading: true, isError: false });

  await answerB(OF_B);
  expect(hook.latest()).toMatchObject({ days: OF_B, loading: false, isError: false });
});

test("A's read answered after the switch is not shown", async () => {
  const answerA = hold();
  await mount();

  const answerB = hold();
  await switchToB();
  await answerA(OF_A);
  expect(hook.latest()).toMatchObject({ days: [], loading: true, isError: false });

  await answerB(OF_B);
  expect(hook.latest()).toMatchObject({ days: OF_B, loading: false, isError: false });
});
