// A failed read again over logged days already shown (the midnight read, or Retry) keeps the
// month and its dots on screen under a notice with Retry. Only a failed read with nothing
// held replaces the month with the error (calendar.error.render.test.tsx).
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import FoodCalendarScreen from '@/app/food/calendar';
import type { LoggedDays } from '@/lib/data/foodDays';
import { isoDate } from '@/lib/date/localDate';
import en from '@/lib/i18n/locales/en.json';
import { allText, findAll, renderScreen } from './helpers';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useFocusEffect: (cb: () => void) => jest.requireActual('react').useEffect(cb, [cb]),
}));

jest.mock('@/lib/design/reduceMotion', () => ({ useReduceMotion: jest.fn(() => true) }));

const mockLoggedDays = jest.fn<LoggedDays, []>();
jest.mock('@/lib/data/foodDays', () => ({
  ...jest.requireActual('@/lib/data/foodDays'),
  useLoggedDays: () => mockLoggedDays(),
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const refetch = jest.fn();
const days: ReadonlySet<string> = new Set([isoDate(new Date())]);

test('a failed read again keeps the month and its dots, with a notice and Retry', () => {
  mockLoggedDays.mockReturnValue({ data: days, days, isLoading: false, loading: false, error: new Error('offline'), refetch });
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <FoodCalendarScreen />
    </SafeAreaProvider>,
  );

  const text = allText(tree);
  // Was the full error screen: the month, its dots and every day to pick were gone.
  expect(text).toContain(en.calendar.jumpToToday);
  expect(findAll(tree, (p) => typeof p.accessibilityLabel === 'string' && p.accessibilityLabel.endsWith(', has food logged')).length).toBeGreaterThan(0);
  expect(text).toContain(en.calendar.loadFailedMessage);
  (findAll(tree, (p) => p.accessibilityLabel === en.common.tryAgain && typeof p.onPress === 'function')[0].props.onPress as () => void)();
  expect(refetch).toHaveBeenCalledTimes(1);
});
