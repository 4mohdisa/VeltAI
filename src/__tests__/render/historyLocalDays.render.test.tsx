// Row 31, round 1598: Meal history's seven local calendar days (src/app/food/history.tsx), read
// from the days it asks api.foodLogs.summary for, pinned at fixed instants in Australia/Adelaide.
// The last three run across the DST start, the DST end and the leap day.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import MealHistoryScreen from '@/app/food/history';
import { api } from '@/lib/api';
import { LOCAL_DAY_CASES, runZone, setClock } from '../helpers/localDateCases';
import { act, renderScreen } from './helpers';

jest.mock('@/lib/api', () => {
  const actual = jest.requireActual('@/lib/api');
  return {
    ...actual,
    api: {
      ...actual.api,
      gym: { listSessions: jest.fn(async () => []) },
      foodLogs: { summary: jest.fn(async () => ({ calories: 0 })) },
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

/** The days history asks for, newest first, with the clock at `at`. */
async function daysAt(at: string): Promise<string[]> {
  setClock(at);
  jest.mocked(api.foodLogs.summary).mockClear();
  renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <MealHistoryScreen />
    </SafeAreaProvider>,
  );
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
  return jest.mocked(api.foodLogs.summary).mock.calls.map(([iso]) => iso as string);
}

afterEach(() => jest.useRealTimers());

test('runs in Australia/Adelaide', () => {
  expect(runZone()).toBe('Australia/Adelaide');
});

test.each(LOCAL_DAY_CASES)('$name ($at): today is the local day', async ({ at, day }) => {
  expect((await daysAt(at))[0]).toBe(day);
});

test.each([
  ['00:01 the day after DST starts', '2026-10-04T13:31:00.000Z', ['2026-10-05', '2026-10-04', '2026-10-03', '2026-10-02', '2026-10-01', '2026-09-30', '2026-09-29']],
  ['00:01 the day after DST ends', '2026-04-05T14:31:00.000Z', ['2026-04-06', '2026-04-05', '2026-04-04', '2026-04-03', '2026-04-02', '2026-04-01', '2026-03-31']],
  ['00:01 the day after the leap day', '2028-02-29T13:31:00.000Z', ['2028-03-01', '2028-02-29', '2028-02-28', '2028-02-27', '2028-02-26', '2028-02-25', '2028-02-24']],
])('%s (%s): the seven days run back one local day at a time', async (_name, at, days) => {
  expect(await daysAt(at)).toEqual(days);
});
