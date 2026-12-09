// PHASE4_ROWS.md row 31: the Training detail's energy card (src/app/dashboard/training.tsx)
// when the read of this week's energy fails and the read of the week before lands.
// useEnergyRange then gives the earlier week's days alone, none of them in this week, and the
// card used to show its "No energy data" empty state, not the failure. The real hooks run
// against a mocked API client, as in trainingEnergyUnit.render.test.tsx.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import TrainingDetailScreen from '@/app/dashboard/training';
import type { GymSession } from '@/lib/api';
import { lastNDates } from '@/lib/data/energyRange';
import en from '@/lib/i18n/locales/en.json';
import type { EnergyBalance, WeeklyEnergyBalance } from '@/lib/types';
import { act, allText, findAll, renderScreen } from './helpers';

const mockListSessions = jest.fn();
const mockGetWeek = jest.fn();
jest.mock('@/lib/api', () => ({
  api: {
    gym: { listSessions: (...args: unknown[]) => mockListSessions(...args) },
    energy: { getWeek: (...args: unknown[]) => mockGetWeek(...args) },
  },
}));

jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null, SkeletonCard: () => null }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

// Wed 25 Nov 2026, with one session logged that day.
const TODAY = '2026-11-25';
const SESSION: GymSession = { id: 's1', user_id: 'u1', date: TODAY, name: 'Push day', notes: null, duration_minutes: 40, created_at: `${TODAY}T09:00:00Z` };
const day = (date: string): EnergyBalance => ({
  date,
  calories_in: 2000,
  calories_out_bmr: 1500,
  calories_out_exercise: 100,
  calories_out_total: 1600,
  net_balance: 400,
  target: 2100,
  variance: -100,
  status: 'surplus',
});
/** The server's answer for the seven days ending on `end`. */
const weekTo = (end: string): WeeklyEnergyBalance => ({
  days: lastNDates(end, 7).map(day),
  weekly_average_in: 2000,
  weekly_average_out: 1600,
  weekly_net: 400,
});

const screen = () => (
  <SafeAreaProvider initialMetrics={METRICS}>
    <TrainingDetailScreen />
  </SafeAreaProvider>
);
const settle = () =>
  act(async () => {
    await new Promise((r) => setImmediate(r));
  });
// Mon 23 to Wed 25 Nov at 100 kcal a day.
const attributed = en.dashboard.trainingEnergyAttributed.replace('{{value}}', '300 kcal');

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(`${TODAY}T12:00:00`), doNotFake: ['nextTick', 'setImmediate', 'setTimeout', 'setInterval', 'queueMicrotask'] });
  mockListSessions.mockResolvedValue([SESSION]);
});
afterEach(() => jest.useRealTimers());

test('this week failed, the week before landed: the energy card shows the failure, not "No energy data"', async () => {
  let thisWeekFails = true;
  mockGetWeek.mockImplementation((end: string) =>
    end === TODAY && thisWeekFails ? Promise.reject(new Error('bad request')) : Promise.resolve(weekTo(end)),
  );
  const tree = renderScreen(screen());
  await settle();
  act(() => tree.update(screen())); // a fresh element, so React does not skip the render

  // Was the empty state: "Lume could not work out what your training burned this week."
  expect(allText(tree)).toContain(en.dashboard.energyLoadFailed);
  expect(allText(tree)).not.toContain(en.dashboard.trainingNoEnergyTitle);
  expect(allText(tree)).not.toContain(attributed);
  // The sessions read landed, so its cards stay.
  expect(allText(tree)).toContain(en.dashboard.minutesTrained);

  thisWeekFails = false;
  const retry = findAll(tree, (p) => p.accessibilityLabel === en.common.tryAgain && typeof p.onPress === 'function')[0];
  act(() => (retry.props.onPress as () => void)());
  await settle();

  expect(allText(tree)).not.toContain(en.dashboard.energyLoadFailed);
  expect(allText(tree)).toContain(attributed);
});

test('the week before failed, this week landed: this week shows', async () => {
  mockGetWeek.mockImplementation((end: string) => (end === TODAY ? Promise.resolve(weekTo(end)) : Promise.reject(new Error('bad request'))));
  const tree = renderScreen(screen());
  await settle();

  expect(allText(tree)).toContain(attributed);
  expect(allText(tree)).not.toContain(en.dashboard.energyLoadFailed);
});
