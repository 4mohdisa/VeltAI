// PHASE4_ROWS.md row 31: This week, Energy and the Training detail's energy card when the app
// comes back to the foreground eight days later. The day changes at once and the new read is
// still in flight, so the days held are all a week or more old. The screens used to call that
// a failed read and show the load failure until the new read landed. The real hooks run
// against a mocked API client, as in weekRecentWindowFailed.render.test.tsx.
import type { JSX } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import TrainingDetailScreen from '@/app/dashboard/training';
import WeekDetailScreen from '@/app/dashboard/week';
import EnergyScreen from '@/app/energy';
import type { GymSession } from '@/lib/api';
import { lastNDates } from '@/lib/data/energyRange';
import en from '@/lib/i18n/locales/en.json';
import type { EnergyBalance, WeeklyEnergyBalance } from '@/lib/types';
import { act, allText, renderScreen } from './helpers';

const mockListSessions = jest.fn();
const mockGetWeek = jest.fn();
jest.mock('@/lib/api', () => ({
  api: {
    gym: { listSessions: (...args: unknown[]) => mockListSessions(...args) },
    energy: { getWeek: (...args: unknown[]) => mockGetWeek(...args) },
  },
}));

jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null, SkeletonCard: () => null }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const LEFT = '2026-11-17';
const BACK = '2026-11-25';
const session = (date: string): GymSession => ({ id: date, user_id: 'u1', date, name: 'Push day', notes: null, duration_minutes: 40, created_at: `${date}T09:00:00Z` });
const day = (date: string): EnergyBalance => ({
  date,
  calories_in: 2000,
  calories_out_bmr: 1500,
  calories_out_exercise: 100,
  calories_out_total: 1600,
  net_balance: 400,
  target: 2100,
  variance: -100,
  status: 'surplus',
});
/** The server's answer for the seven days ending on `end`. */
const weekTo = (end: string): WeeklyEnergyBalance => ({
  days: lastNDates(end, 7).map(day),
  weekly_average_in: 2000,
  weekly_average_out: 1600,
  weekly_net: 400,
});

const settle = () =>
  act(async () => {
    await new Promise((r) => setImmediate(r));
  });

let toForeground: ((next: AppStateStatus) => void)[];

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(`${LEFT}T12:00:00`), doNotFake: ['nextTick', 'setImmediate', 'setTimeout', 'setInterval', 'queueMicrotask'] });
  toForeground = [];
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    toForeground.push(listener as (next: AppStateStatus) => void);
    return { remove: () => undefined } as ReturnType<typeof AppState.addEventListener>;
  });
  mockListSessions.mockResolvedValue([session(LEFT), session(BACK)]);
});
afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

test.each<[string, () => JSX.Element]>([
  ['This week', WeekDetailScreen],
  ['Energy', EnergyScreen],
  ['Training energy card', TrainingDetailScreen],
])('%s: back after eight days, no load failure while the new read runs; a failed one still shows', async (_name, Screen) => {
  mockGetWeek.mockImplementation((end: string) => Promise.resolve(weekTo(end)));
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <Screen />
    </SafeAreaProvider>,
  );
  await settle();
  expect(allText(tree)).not.toContain(en.dashboard.energyLoadFailed);

  // This week's read hangs, then fails; the week before lands.
  let failThisWeek: (reason: Error) => void = () => undefined;
  mockGetWeek.mockImplementation((end: string) =>
    end === BACK ? new Promise((_resolve, reject) => (failThisWeek = reject)) : Promise.resolve(weekTo(end)),
  );
  jest.setSystemTime(new Date(`${BACK}T12:00:00`));
  act(() => toForeground.forEach((listener) => listener('active')));
  await settle();
  expect(mockGetWeek).toHaveBeenCalledWith(BACK);
  expect(allText(tree)).not.toContain(en.dashboard.energyLoadFailed);

  failThisWeek(new Error('bad request'));
  await settle();
  expect(allText(tree)).toContain(en.dashboard.energyLoadFailed);

  act(() => tree.unmount());
});
