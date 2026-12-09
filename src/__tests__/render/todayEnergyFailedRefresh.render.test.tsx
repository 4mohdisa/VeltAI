/**
 * @jest-environment ./src/__tests__/mocks/timeZoneEnvironment.js
 * @jest-environment-options {"timeZone": "Australia/Adelaide", "customExportConditions": ["require", "react-native"]}
 */
// Row 31: Summary (src/app/(tabs)/index.tsx). A pull to refresh whose energy read fails used
// to swap the Energy balance and This week cards for their load-failed text, and just after
// midnight Energy balance said there was no data for today until the new day's read landed.
// Both cards now keep the last week a read landed. Mounts the real screen over the real
// stores and hooks, with fetch stubbed and a fake clock in Adelaide.
import { AppState } from 'react-native';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import DashboardScreen from '@/app/(tabs)/index';
import { lastNDates } from '@/lib/data/energyRange';
import { useFoodStore } from '@/lib/data/foodStore';
import { useGymStore } from '@/lib/data/gymStore';
import en from '@/lib/i18n/locales/en.json';
import { act, findAll, renderScreen } from './helpers';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
  useFocusEffect: (cb: () => void) => jest.requireActual('react').useEffect(cb, [cb]),
}));
jest.mock('@/components/ai', () => ({ MorningBriefCard: () => null }));
jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null, SkeletonCard: () => null }));
jest.mock('@/components/display/StreakFlame', () => ({ StreakFlame: () => null }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const DAY = '2026-11-30';
const NEXT = '2026-12-01';
/** What each day's last row says was eaten, the figure both cards draw from. */
const EATEN = { [DAY]: 1510, [NEXT]: 930 };
const SHOWN = { [DAY]: '1,510', [NEXT]: '930' };

const json = (data: unknown) => Promise.resolve({ ok: true, status: 200, json: async () => ({ data, error: null }) });
const energyWeek = (end: keyof typeof EATEN) => ({
  days: lastNDates(end, 7).map((date) => ({
    date,
    calories_in: date === end ? EATEN[end] : 1800,
    calories_out_bmr: 1600,
    calories_out_exercise: 0,
    calories_out_total: 1600,
    net_balance: (date === end ? EATEN[end] : 1800) - 1600,
    target: 2000,
    variance: -200,
    status: 'deficit',
  })),
  weekly_average_in: 1759,
  weekly_average_out: 1600,
  weekly_net: 159,
});

/** How the next energy week reads answer. */
let weekRead: 'lands' | 'fails' | 'hangs';
let tree: ReturnType<typeof renderScreen>;

const pass = (ms: number) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
const cardErrors = () => findAll(tree, (p) => 'energyUnit' in p && 'loading' in p && 'error' in p).map((c) => c.props.error);
const shows = (text: string) => findAll(tree, (p) => [p.children].flat().join('') === text).length > 0;
const pullToRefresh = () => {
  const [scroll] = findAll(tree, (p) => typeof p.onRefresh === 'function');
  act(() => (scroll.props.onRefresh as () => void)());
};

beforeEach(async () => {
  jest.useFakeTimers({ now: new Date(2026, 10, 30, 23, 50) });
  jest.spyOn(AppState, 'addEventListener').mockReturnValue({ remove: () => undefined });
  useGymStore.getState().reset();
  useFoodStore.getState().reset();
  weekRead = 'lands';
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn((url: string) => {
    const { pathname, searchParams } = new URL(url);
    if (pathname !== '/api/energy-balance/week') return json([]);
    if (weekRead === 'hangs') return new Promise(() => undefined);
    if (weekRead === 'fails') return Promise.reject(new Error('offline'));
    return json(energyWeek(searchParams.get('end') as keyof typeof EATEN));
  });
  tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <DashboardScreen />
    </SafeAreaProvider>,
  );
  await pass(1000);
});
afterEach(() => {
  act(() => tree.unmount());
  jest.restoreAllMocks();
  jest.useRealTimers();
});

test('a pull to refresh that fails keeps both energy cards, with no load-failed text', async () => {
  expect(cardErrors()).toEqual([false, false]);
  expect(shows(SHOWN[DAY])).toBe(true);

  weekRead = 'fails';
  pullToRefresh();
  await pass(5000);

  // Was [true, true], the figure gone and the load-failed text on both cards.
  expect(cardErrors()).toEqual([false, false]);
  expect(shows(SHOWN[DAY])).toBe(true);
  expect(shows(en.dashboard.energyBalance.loadFailed)).toBe(false);
  expect(shows(en.dashboard.weekCardLoadFailed)).toBe(false);
});

test('just after midnight Energy balance keeps the last day until the new day is read', async () => {
  weekRead = 'hangs';
  await pass(10 * 60_000 + 1000); // one second into the new day, inside the API client's timeout

  // Was "No energy data for today" while the read ran.
  expect(shows(SHOWN[DAY])).toBe(true);
  expect(shows(en.dashboard.energyBalance.noDataToday)).toBe(false);

  weekRead = 'lands';
  pullToRefresh();
  await pass(1000);
  expect(shows(SHOWN[NEXT])).toBe(true);
  expect(shows(SHOWN[DAY])).toBe(false);
});

test('a new day whose read fails shows the failure, not the day before as today', async () => {
  weekRead = 'fails';
  await pass(15 * 60_000);

  expect(cardErrors()).toEqual([true, true]);
  expect(shows(SHOWN[DAY])).toBe(false);
  expect(shows(en.dashboard.energyBalance.loadFailed)).toBe(true);
});
