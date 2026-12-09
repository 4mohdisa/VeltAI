// PHASE3_ROWS.md row 13, Pick a day sheet (src/app/food/calendar.tsx) when the
// logged-days read fails. A failed read shows the shared ErrorState with Retry
// instead of a dotless month that would claim nothing was logged. useLoggedDays
// is stubbed per test so each state is driven directly.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import FoodCalendarScreen from '@/app/food/calendar';
import type { LoggedDays } from '@/lib/data/foodDays';
import { isoDate } from '@/lib/date/localDate';
import en from '@/lib/i18n/locales/en.json';
import { act, allText, buttonWithTitle, findAll, renderScreen } from './helpers';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useFocusEffect: (cb: () => void) => jest.requireActual('react').useEffect(cb, [cb]),
}));

jest.mock('@/lib/design/reduceMotion', () => ({ useReduceMotion: jest.fn(() => true) }));

// The skeleton animates through reanimated's useReducedMotion, which this render environment
// lacks; a host stand-in keeps it findable.
jest.mock('@/components/display/LoadingSkeleton', () => ({
  SkeletonList: () => jest.requireActual('react').createElement('View', { testID: 'skeleton-list' }),
}));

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

function state(error: Error | null): LoggedDays {
  const days: ReadonlySet<string> = new Set<string>();
  return { data: days, days, isLoading: false, loading: false, error, refetch };
}

function renderCalendar() {
  return renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <FoodCalendarScreen />
    </SafeAreaProvider>,
  );
}

beforeEach(() => {
  refetch.mockClear();
});

test('a failed read shows the error message and a Retry button, not the month', () => {
  mockLoggedDays.mockReturnValue(state(new TypeError('Network request failed')));
  const tree = renderCalendar();

  const text = allText(tree);
  expect(text).toContain(en.calendar.loadFailedTitle);
  expect(text).toContain(en.calendar.loadFailedMessage);
  expect(buttonWithTitle(tree, en.errorState.retry)).toBeDefined();
  expect(text).not.toContain(en.calendar.jumpToToday);
});

test('pressing Retry calls refetch', () => {
  mockLoggedDays.mockReturnValue(state(new TypeError('Network request failed')));
  const tree = renderCalendar();

  (buttonWithTitle(tree, en.errorState.retry)!.props.onPress as () => void)();
  expect(refetch).toHaveBeenCalledTimes(1);
});

test('a successful read shows the month and no error message', () => {
  mockLoggedDays.mockReturnValue(state(null));
  const tree = renderCalendar();

  const text = allText(tree);
  expect(text).not.toContain(en.calendar.loadFailedTitle);
  expect(text).not.toContain(en.calendar.loadFailedMessage);
  expect(text).toContain(en.calendar.jumpToToday);
});

const TODAY = isoDate(new Date());
const reading = (days: ReadonlySet<string>, isLoading: boolean): LoggedDays => ({
  data: days,
  days,
  isLoading,
  loading: isLoading,
  error: null,
  refetch,
});
const hasSkeleton = (tree: ReturnType<typeof renderCalendar>) =>
  findAll(tree, (p) => p.testID === 'skeleton-list').length > 0;
const dotLabels = (tree: ReturnType<typeof renderCalendar>) =>
  findAll(tree, (p) => typeof p.accessibilityLabel === 'string' && p.accessibilityLabel.endsWith(en.calendar.dayLogged.replace('{{date}}', '')));

test('a read in flight shows the loading state, not a dotless month', () => {
  mockLoggedDays.mockReturnValue(reading(new Set(), true));
  const tree = renderCalendar();

  expect(hasSkeleton(tree)).toBe(true);
  expect(allText(tree)).not.toContain(en.calendar.jumpToToday);
  expect(dotLabels(tree)).toHaveLength(0);
});

test('when the read lands, the loading state gives way to the month with its dots', () => {
  mockLoggedDays.mockReturnValue(reading(new Set(), true));
  const tree = renderCalendar();

  expect(hasSkeleton(tree)).toBe(true);
  mockLoggedDays.mockReturnValue(reading(new Set([TODAY]), false));
  act(() => {
    tree.update(
      <SafeAreaProvider initialMetrics={METRICS}>
        <FoodCalendarScreen />
      </SafeAreaProvider>,
    );
  });
  expect(hasSkeleton(tree)).toBe(false);
  expect(allText(tree)).toContain(en.calendar.jumpToToday);
  expect(dotLabels(tree).length).toBeGreaterThan(0);
});

test('a read again over days already held keeps the month and its dots', () => {
  mockLoggedDays.mockReturnValue(reading(new Set([TODAY]), false));
  const tree = renderCalendar();
  mockLoggedDays.mockReturnValue(reading(new Set([TODAY]), true));
  act(() => {
    tree.update(
      <SafeAreaProvider initialMetrics={METRICS}>
        <FoodCalendarScreen />
      </SafeAreaProvider>,
    );
  });

  expect(hasSkeleton(tree)).toBe(false);
  expect(dotLabels(tree).length).toBeGreaterThan(0);
});
