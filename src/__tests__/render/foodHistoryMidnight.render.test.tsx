// Row 31: Meal history (src/app/food/history.tsx) left open past midnight. Its labels were fixed
// when the days were read, so the day that had just ended still said "Today" and the new day
// was missing. The real screen with a fake clock and timers; the API is mocked.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import MealHistoryScreen from '@/app/food/history';
import { useFoodStore } from '@/lib/data/foodStore';
import en from '@/lib/i18n/locales/en.json';
import { act, findAll, renderScreen } from './helpers';

jest.mock('@/lib/api', () => {
  const actual = jest.requireActual('@/lib/api');
  return {
    ...actual,
    api: {
      ...actual.api,
      gym: { listSessions: jest.fn(async () => []) },
      foodLogs: { summary: jest.fn(async () => ({ calories: 1200 })) },
    },
  };
});

jest.mock('@/components/display/LoadingSkeleton', () => ({
  Skeleton: () => null,
  SkeletonCard: () => null,
  SkeletonList: () => null,
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const pass = (ms: number) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });

afterEach(() => jest.useRealTimers());

test('past midnight, the day that ended is Yesterday and the new day is Today', async () => {
  jest.useFakeTimers({ now: new Date(2026, 10, 30, 23, 50) });
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <MealHistoryScreen />
    </SafeAreaProvider>,
  );
  await pass(0);
  /** Opens the row whose label is `day`, and says which date it opened. */
  const open = (day: string) => {
    const row = findAll(
      tree,
      (p) => typeof p.onPress === 'function' && typeof p.accessibilityLabel === 'string' && p.accessibilityLabel.startsWith(`${day},`),
    )[0];
    act(() => (row.props.onPress as () => void)());
    return useFoodStore.getState().selectedDate;
  };
  expect(open(en.foodLog.today)).toBe('2026-11-30');

  await pass(11 * 60_000);

  // Was 2026-11-30 and 2026-11-29: the labels of the rows read before midnight.
  expect(open(en.foodLog.today)).toBe('2026-12-01');
  expect(open(en.history.yesterday)).toBe('2026-11-30');
});
