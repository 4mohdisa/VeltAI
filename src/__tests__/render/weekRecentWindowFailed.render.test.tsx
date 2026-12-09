// PHASE4_ROWS.md row 31: the This week detail (src/app/dashboard/week.tsx) when the read of
// this week fails and the read of the week before lands. useEnergyRange then gives the earlier
// week's days alone, and the screen used to show them as this week, with no failure notice.
// The real hook runs against a mocked API client, as in weekUnit.render.test.tsx.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import WeekDetailScreen from '@/app/dashboard/week';
import { lastNDates } from '@/lib/data/energyRange';
import en from '@/lib/i18n/locales/en.json';
import type { EnergyBalance, WeeklyEnergyBalance } from '@/lib/types';
import { act, allText, findAll, renderScreen } from './helpers';

const mockGetWeek = jest.fn();
jest.mock('@/lib/api', () => ({
  api: {
    energy: { getWeek: (...args: unknown[]) => mockGetWeek(...args) },
  },
}));

jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null, SkeletonCard: () => null }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const TODAY = '2026-09-13';
const day = (date: string): EnergyBalance => ({
  date,
  calories_in: 2000,
  calories_out_bmr: 1500,
  calories_out_exercise: 300,
  calories_out_total: 1800,
  net_balance: 200,
  target: 2100,
  variance: -100,
  status: 'surplus',
});
/** The server's answer for the seven days ending on `end`. */
const weekTo = (end: string): WeeklyEnergyBalance => ({
  days: lastNDates(end, 7).map(day),
  weekly_average_in: 2000,
  weekly_average_out: 1800,
  weekly_net: 200,
});

const screen = () => (
  <SafeAreaProvider initialMetrics={METRICS}>
    <WeekDetailScreen />
  </SafeAreaProvider>
);
const settle = () =>
  act(async () => {
    await new Promise((r) => setImmediate(r));
  });
const eatenPerDay = en.dashboard.kcalEatenPerDay.replace('{{unit}}', 'kcal');

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(`${TODAY}T12:00:00`), doNotFake: ['nextTick', 'setImmediate', 'setTimeout', 'setInterval', 'queueMicrotask'] });
});
afterEach(() => jest.useRealTimers());

test('this week failed, the week before landed: the failure shows, not last week as this week', async () => {
  let thisWeekFails = true;
  mockGetWeek.mockImplementation((end: string) =>
    end === TODAY && thisWeekFails ? Promise.reject(new Error('bad request')) : Promise.resolve(weekTo(end)),
  );
  const tree = renderScreen(screen());
  await settle();
  act(() => tree.update(screen())); // a fresh element, so React does not skip the render

  // Was the week of 31 Aug to 6 Sep under the This week title, its last day drawn as today.
  expect(allText(tree)).toContain(en.dashboard.energyLoadFailed);
  expect(allText(tree)).not.toContain(eatenPerDay);

  thisWeekFails = false;
  const retry = findAll(tree, (p) => p.accessibilityLabel === en.common.tryAgain && typeof p.onPress === 'function')[0];
  act(() => (retry.props.onPress as () => void)());
  await settle();

  expect(allText(tree)).not.toContain(en.dashboard.energyLoadFailed);
  expect(allText(tree)).toContain(eatenPerDay);
});

test('the week before failed, this week landed: this week shows', async () => {
  mockGetWeek.mockImplementation((end: string) => (end === TODAY ? Promise.resolve(weekTo(end)) : Promise.reject(new Error('bad request'))));
  const tree = renderScreen(screen());
  await settle();

  expect(allText(tree)).toContain(eatenPerDay);
  expect(allText(tree)).not.toContain(en.dashboard.energyLoadFailed);
});
