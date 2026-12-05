/**
 * @jest-environment ./src/__tests__/mocks/timeZoneEnvironment.js
 * @jest-environment-options {"timeZone": "Australia/Adelaide", "customExportConditions": ["require", "react-native"]}
 */
// PHASE4_ROWS.md row 31: Gym history left open past local midnight names each session's
// day against the new day, so a session from before midnight reads Yesterday, not Today.
// Mounts the real screen, store and mapper with a fake clock and timers, in Adelaide;
// @/lib/api and AppState are mocked.
import { AppState } from 'react-native';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import GymHistoryScreen from '@/app/gym/history';
import { useGymStore } from '@/lib/data/gymStore';
import en from '@/lib/i18n/locales/en.json';
import { act, findAll, renderScreen } from './helpers';

jest.mock('@/lib/api', () => ({
  api: {
    gym: {
      listSessions: async () => [
        { id: 's1', user_id: 'u1', date: '2026-11-30', name: 'Push day', notes: null, duration_minutes: 45, created_at: '2026-11-30T09:00:00Z' },
      ],
      streak: async () => ({
        current_streak: 1,
        longest_streak: 1,
        last_gym_date: '2026-11-30',
        freeze_used: false,
        last_freeze_date: null,
        total_days: 1,
      }),
    },
  },
}));
jest.mock('@/components/display/LoadingSkeleton', () => ({ SkeletonList: () => null }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const pass = (ms: number) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 10, 30, 23, 50) });
  jest.spyOn(AppState, 'addEventListener').mockReturnValue({ remove: () => undefined } as never);
  useGymStore.getState().reset();
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

test('a session from before midnight reads Yesterday once the day changes', async () => {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <GymHistoryScreen />
    </SafeAreaProvider>,
  );
  await pass(0);
  const label = (text: string) => findAll(tree, (p) => p.children === text || (Array.isArray(p.children) && p.children.join('') === text)).length > 0;
  expect(label(en.foodLog.today)).toBe(true);

  await pass(11 * 60_000);

  expect(label(en.history.yesterday)).toBe(true);
  expect(label(en.foodLog.today)).toBe(false);
});
