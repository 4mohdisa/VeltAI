// Row 31, round 276: the Pick a day sheet (src/app/food/calendar.tsx) goes back to Food when a
// day is picked or the sheet is closed. Opened with nothing behind it (a deep link, or a
// restored launch), back() did nothing; it now replaces the sheet with the Food tab, as
// closeOrFallback does on Meal history. useLoggedDays is stubbed as in calendar.error.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import FoodCalendarScreen from '@/app/food/calendar';
import type { LoggedDays } from '@/lib/data/foodDays';
import en from '@/lib/i18n/locales/en.json';
import { act, findAll, renderScreen } from './helpers';

jest.mock('@/lib/design/reduceMotion', () => ({ useReduceMotion: jest.fn(() => true) }));

jest.mock('@/components/display/LoadingSkeleton', () => ({
  SkeletonList: () => null,
}));

jest.mock('@/lib/data/foodDays', () => ({
  ...jest.requireActual('@/lib/data/foodDays'),
  useLoggedDays: (): LoggedDays => {
    const days: ReadonlySet<string> = new Set<string>();
    return { data: days, days, isLoading: false, loading: false, error: null, refetch: jest.fn() };
  },
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

function press(label: string): void {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <FoodCalendarScreen />
    </SafeAreaProvider>,
  );
  const button = findAll(tree, (p) => p.accessibilityLabel === label && typeof p.onPress === 'function')[0];
  expect(button).toBeDefined();
  act(() => (button.props.onPress as () => void)());
}

afterEach(() => jest.restoreAllMocks());

test('picking a day goes back to the screen behind the sheet when there is one', () => {
  jest.spyOn(router, 'canGoBack').mockReturnValue(true);
  press(en.calendar.jumpToToday);
  expect(router.back).toHaveBeenCalledTimes(1);
  expect(router.replace).not.toHaveBeenCalled();
});

test('picking a day opens the Food tab when the sheet has nothing behind it', () => {
  jest.spyOn(router, 'canGoBack').mockReturnValue(false);
  press(en.calendar.jumpToToday);
  expect(router.back).not.toHaveBeenCalled();
  expect(router.replace).toHaveBeenCalledWith('/(tabs)/food');
});

test('closing the sheet opens the Food tab when it has nothing behind it', () => {
  jest.spyOn(router, 'canGoBack').mockReturnValue(false);
  press(en.common.close);
  expect(router.back).not.toHaveBeenCalled();
  expect(router.replace).toHaveBeenCalledWith('/(tabs)/food');
});
