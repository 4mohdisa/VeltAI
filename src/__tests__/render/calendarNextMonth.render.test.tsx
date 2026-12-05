// Row 31, round 1605: the Pick a day sheet's Next month control (src/app/food/calendar.tsx) is
// off once the shown month is today's month or later, comparing year and month together. It
// compared the month number alone, so a later month with another number left it on. The clock
// is fixed in Australia/Adelaide and today read with isoDate; the shown month is the selected day.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import FoodCalendarScreen from '@/app/food/calendar';
import { useFoodStore } from '@/lib/data/foodStore';
import { isoDate } from '@/lib/date/localDate';
import en from '@/lib/i18n/locales/en.json';
import { runZone, setClock } from '../helpers/localDateCases';
import { findAll, renderScreen, unmountAll } from './helpers';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useFocusEffect: (cb: () => void) => jest.requireActual('react').useEffect(cb, [cb]),
}));

jest.mock('@/lib/design/reduceMotion', () => ({ useReduceMotion: jest.fn(() => true) }));

jest.mock('@/components/display/LoadingSkeleton', () => ({
  Skeleton: () => null,
  SkeletonCard: () => null,
  SkeletonList: () => null,
}));

jest.mock('@/lib/data/foodDays', () => {
  const actual = jest.requireActual('@/lib/data/foodDays');
  const days = new Set<string>();
  return {
    ...actual,
    useLoggedDays: () => ({ data: days, days, isLoading: false, loading: false, error: null, refetch: () => undefined }),
  };
});

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

/** Midday on Sun 6 Dec 2026 and on Sat 9 Jan 2027, Adelaide (ACDT, +10:30). */
const DEC_6_2026 = '2026-12-06T01:30:00.000Z';
const JAN_9_2027 = '2027-01-09T01:30:00.000Z';

/** Whether Next month is off with the clock at `at` and the sheet showing `shown`'s month. */
function nextMonthDisabledAt(at: string, shown: string): boolean {
  setClock(at);
  useFoodStore.setState({ selectedDate: shown, selectedOn: isoDate() });
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <FoodCalendarScreen />
    </SafeAreaProvider>,
  );
  return findAll(tree, (p) => p.accessibilityLabel === en.calendar.nextMonth)[0].props.disabled === true;
}

afterEach(() => {
  unmountAll();
  jest.useRealTimers();
  useFoodStore.getState().reset();
});

test('runs in Australia/Adelaide', () => {
  expect(runZone()).toBe('Australia/Adelaide');
});

test.each([
  ["today's month", DEC_6_2026, '2026-12-15', true],
  ["today's month, from its last day", DEC_6_2026, '2026-12-31', true],
  ['a year ahead, the same month number', DEC_6_2026, '2027-12-01', true],
  ['a later month with another number', DEC_6_2026, '2027-01-15', true],
  ['a later month in the same year', JAN_9_2027, '2027-03-01', true],
  ["the month before today's", DEC_6_2026, '2026-11-30', false],
  ['December, with today in the January after', JAN_9_2027, '2026-12-31', false],
  ['a year back, the same month number', DEC_6_2026, '2025-12-06', false],
])('showing %s (today %s, shown %s), Next month disabled is %s', (_case, at, shown, disabled) => {
  expect(nextMonthDisabledAt(at, shown)).toBe(disabled);
});
