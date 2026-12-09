// Energy screen (PHASE2_ROWS.md row 18) — no render test exercised real hook
// data states before. detailChrome.render.test.tsx already mounts this screen,
// but only for one job: a byte-identical chrome snapshot against a hook
// mocked with fixed days. This file mocks the API client instead (the same
// jest.fn() pattern as quickAdd.render.test.tsx) so the real useEnergyRange
// hook — its fetch, merge and loading lifecycle — runs, and covers the states
// that file does not: a successful real-data render, the no-data empty state,
// and the failed-fetch state, which shows the load-failed notice instead of the
// no-data empty state.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import EnergyScreen from '@/app/energy';
import { useEnergyRange } from '@/lib/data/energyRange';
import i18n from '@/lib/i18n';
import en from '@/lib/i18n/locales/en.json';
import es from '@/lib/i18n/locales/es.json';
import type { EnergyBalance, WeeklyEnergyBalance } from '@/lib/types';
import { readHook } from '../helpers/useApiHarness';
import { act, allText, buttonWithTitle, renderScreen } from './helpers';

// The loading state's two Skeletons animate through reanimated's
// useReducedMotion, which this render environment does not provide (same gap
// noted in dashboardSummary.render.test.tsx and integrations.render.test.tsx).
// None of these tests assert on the loading state, so a plain stand-in is enough.
jest.mock('@/components/display', () => ({
  ...jest.requireActual('@/components/display'),
  Skeleton: () => null,
}));

const mockGetWeek = jest.fn();
jest.mock('@/lib/api', () => ({
  api: { energy: { getWeek: (...args: unknown[]) => mockGetWeek(...args) } },
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const FIXTURE_DAYS: EnergyBalance[] = [
  { date: '2026-01-13', calories_in: 1800, calories_out_bmr: 1500, calories_out_exercise: 0, calories_out_total: 1500, net_balance: 300, target: 2100, variance: null, status: 'surplus' },
  { date: '2026-01-14', calories_in: 1900, calories_out_bmr: 1500, calories_out_exercise: 300, calories_out_total: 1800, net_balance: 100, target: 2100, variance: null, status: 'surplus' },
  { date: '2026-01-15', calories_in: 2000, calories_out_bmr: 1500, calories_out_exercise: 250, calories_out_total: 1750, net_balance: 250, target: 2100, variance: null, status: 'surplus' },
];

const weekly = (days: EnergyBalance[]): WeeklyEnergyBalance => ({
  days,
  weekly_average_in: 1900,
  weekly_average_out: 1683,
  weekly_net: 217,
});

const settle = async () => {
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
};

// The fixture's days end on Thu 15 Jan 2026, so that is today: the server answers with the
// seven days up to the day asked for, and older days alone are a failed read of this week.
beforeAll(() => {
  jest.useFakeTimers({ now: new Date('2026-01-15T12:00:00'), doNotFake: ['nextTick', 'setImmediate', 'setTimeout', 'setInterval', 'queueMicrotask'] });
});
afterAll(() => jest.useRealTimers());

beforeEach(() => {
  mockGetWeek.mockClear();
});

test('renders the real fourteen-day merge once both windows resolve', async () => {
  mockGetWeek.mockResolvedValue(weekly(FIXTURE_DAYS));

  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <EnergyScreen />
    </SafeAreaProvider>,
  );
  await settle();

  const text = allText(tree);
  expect(text).toContain('+250');
  expect(text).toContain('kcal surplus');
  expect(text).toContain('Breakdown');
  expect(text).not.toContain('No data yet');
});

test('shows the no-data empty state when both windows resolve with no days', async () => {
  mockGetWeek.mockResolvedValue(weekly([]));

  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <EnergyScreen />
    </SafeAreaProvider>,
  );
  await settle();

  const text = allText(tree);
  expect(text).toContain('No data yet');
  expect(text).toContain('Log some food and workouts to see your daily energy balance.');
});

test('Fix 19: the no-data empty state opens Log gym, the route the Gym tab uses', async () => {
  mockGetWeek.mockResolvedValue(weekly([]));
  jest.mocked(router.push).mockClear();

  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <EnergyScreen />
    </SafeAreaProvider>,
  );
  await settle();

  act(() => (buttonWithTitle(tree, en.addMenu.logGymSession)!.props.onPress as () => void)());
  expect(router.push).toHaveBeenCalledWith('/gym/log-session');
});

test('a failed fetch shows the load-failed notice, not the no-data empty state', async () => {
  mockGetWeek.mockRejectedValue(new Error('network request failed'));

  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <EnergyScreen />
    </SafeAreaProvider>,
  );
  await settle();

  const text = allText(tree);
  expect(text).toContain(en.dashboard.energyLoadFailed);
  expect(text).not.toContain('No data yet');
});

test('useEnergyRange reports isError when the request fails', async () => {
  mockGetWeek.mockRejectedValue(new Error('network request failed'));
  expect(await readHook(useEnergyRange)).toMatchObject({ days: [], loading: false, isError: true });
});

test('useEnergyRange keeps the other week and reports no error when only one week read fails', async () => {
  mockGetWeek
    .mockRejectedValueOnce(new Error('network request failed'))
    .mockResolvedValueOnce(weekly(FIXTURE_DAYS));
  expect(await readHook(useEnergyRange)).toMatchObject({ days: FIXTURE_DAYS, loading: false, isError: false });
  expect(mockGetWeek).toHaveBeenCalledTimes(2);
});

describe('follows the app language', () => {
  afterAll(async () => {
    await act(async () => {
      await i18n.changeLanguage('en');
    });
  });

  test.each([
    ['en', en, '1,683'],
    ['es', es, '1683'],
  ])('%s: the average burn line, legend and breakdown', async (lang, strings, average) => {
    await act(async () => {
      await i18n.changeLanguage(lang);
    });
    mockGetWeek.mockResolvedValue(weekly(FIXTURE_DAYS));
    const tree = renderScreen(
      <SafeAreaProvider initialMetrics={METRICS}>
        <EnergyScreen />
      </SafeAreaProvider>,
    );
    await settle();

    const text = allText(tree);
    // Burns 1,500 / 1,800 / 1,750 average to 1,683, in the language's own
    // number format (Spanish does not group four-digit numbers).
    expect(text).toContain(strings.dashboard.energyAverageBurned.replace('{{value}}', `${average} kcal`));
    expect(text).toContain(strings.dashboard.eatenAgainstBurned);
    expect(text).toContain(strings.dashboard.breakdown);
  });
});
