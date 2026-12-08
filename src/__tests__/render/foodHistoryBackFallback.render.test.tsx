// Row 31, round 275: a day row on Meal history goes back to Food. Opened with nothing behind
// it (a deep link, or a restored launch), back() did nothing and the row seemed dead; it now
// replaces the screen with the Food tab, as closeOrFallback does for the other Food screens.
import { router } from 'expo-router';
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

async function tapYesterday(): Promise<void> {
  (api.gym.listSessions as jest.Mock).mockResolvedValue([]);
  (api.foodLogs.summary as jest.Mock).mockResolvedValue({ calories: 500 });
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <MealHistoryScreen />
    </SafeAreaProvider>,
  );
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
  const label = en.history.rowGymMissed.replace('{{day}}', en.history.yesterday).replace('{{energy}}', formatCalories(500));
  const row = findAll(tree, (p) => p.accessibilityLabel === label && typeof p.onPress === 'function')[0];
  expect(row).toBeDefined();
  act(() => (row.props.onPress as () => void)());
}

afterEach(() => jest.restoreAllMocks());

test('a day row goes back to the screen behind Meal history when there is one', async () => {
  jest.spyOn(router, 'canGoBack').mockReturnValue(true);
  await tapYesterday();
  expect(router.back).toHaveBeenCalledTimes(1);
  expect(router.replace).not.toHaveBeenCalled();
});

test('a day row opens the Food tab when Meal history has nothing behind it', async () => {
  jest.spyOn(router, 'canGoBack').mockReturnValue(false);
  await tapYesterday();
  expect(router.back).not.toHaveBeenCalled();
  expect(router.replace).toHaveBeenCalledWith('/(tabs)/food');
});
