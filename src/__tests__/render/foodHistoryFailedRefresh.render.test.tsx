// A failed pull to refresh over days already shown keeps them under a notice with Try again.
// Only a failed read with nothing held replaces the list with the error.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import MealHistoryScreen from '@/app/food/history';
import { api } from '@/lib/api';
import { formatCalories } from '@/lib/formatting';
import en from '@/lib/i18n/locales/en.json';
import { act, findAll, renderScreen } from './helpers';

jest.mock('@/lib/api', () => {
  const actual = jest.requireActual('@/lib/api');
  return {
    ...actual,
    api: {
      ...actual.api,
      gym: { listSessions: jest.fn() },
      foodLogs: { summary: jest.fn() },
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

const settle = () =>
  act(async () => {
    await new Promise((r) => setImmediate(r));
  });

test('a failed pull to refresh keeps the days shown, with a notice and Try again', async () => {
  (api.gym.listSessions as jest.Mock).mockResolvedValue([]);
  (api.foodLogs.summary as jest.Mock).mockResolvedValue({ calories: 500 });
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <MealHistoryScreen />
    </SafeAreaProvider>,
  );
  await settle();
  const yesterday = en.history.rowGymMissed
    .replace('{{day}}', en.history.yesterday)
    .replace('{{energy}}', formatCalories(500));
  const hasYesterday = () => findAll(tree, (p) => p.accessibilityLabel === yesterday).length > 0;
  expect(hasYesterday()).toBe(true);

  (api.foodLogs.summary as jest.Mock).mockRejectedValue(new Error('offline'));
  const refresh = findAll(tree, (p) => typeof p.onRefresh === 'function')[0];
  act(() => (refresh.props.onRefresh as () => void)());
  await settle();

  // Was the full error screen: the week already read was gone.
  expect(hasYesterday()).toBe(true);
  expect(findAll(tree, (p) => p.children === en.history.loadFailed).length).toBeGreaterThan(0);
  expect(findAll(tree, (p) => p.accessibilityLabel === en.common.tryAgain && typeof p.onPress === 'function').length).toBeGreaterThan(0);
});
