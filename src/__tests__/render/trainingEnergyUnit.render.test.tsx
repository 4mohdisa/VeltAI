// PHASE4_ROWS.md row 31: the Training detail (src/app/dashboard/training.tsx) shows training
// energy in the user's energy unit, as the other Summary detail screens do. It used to print
// kcal whatever the preference. @/lib/api is mocked at the boundary, as in training.render.test.tsx.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import TrainingDetailScreen from '@/app/dashboard/training';
import type { GymSession } from '@/lib/api';
import { useSettingsStore } from '@/lib/settings/store';
import type { EnergyBalance } from '@/lib/types';
import { act, allText, findAll, renderScreen } from './helpers';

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

// Wed 25 Nov 2026: one session and 300 kcal of training this week.
const DAY = '2026-11-25';
const SESSION: GymSession = { id: 's1', user_id: 'u1', date: DAY, name: 'Push day', notes: null, duration_minutes: 40, created_at: `${DAY}T09:00:00Z` };
const ENERGY: EnergyBalance = {
  date: DAY,
  calories_in: 2000,
  calories_out_bmr: 1500,
  calories_out_exercise: 300,
  calories_out_total: 1800,
  net_balance: 200,
  target: 2100,
  variance: -100,
  status: 'surplus',
};

const screen = () => (
  <SafeAreaProvider initialMetrics={METRICS}>
    <TrainingDetailScreen />
  </SafeAreaProvider>
);

afterEach(() => {
  jest.useRealTimers();
  useSettingsStore.getState().reset();
});

test('training energy follows the energy unit: kcal, then kJ after the preference changes', async () => {
  jest.useFakeTimers({ now: new Date(`${DAY}T12:00:00`), doNotFake: ['nextTick', 'setImmediate', 'setTimeout', 'setInterval', 'queueMicrotask'] });
  mockListSessions.mockResolvedValue([SESSION]);
  mockGetWeek.mockResolvedValue({ days: [ENERGY] });
  const tree = renderScreen(screen());
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
  expect(allText(tree)).toContain('300 kcal attributed to training this week.');

  act(() => useSettingsStore.getState().setUnit('energy', 'kJ'));
  act(() => tree.update(screen())); // a fresh element, so React does not skip the render

  const text = allText(tree);
  // Was still "300 kcal": 300 kcal is 1,255 kJ.
  expect(text).toContain('1,255 kJ attributed to training this week.');
  expect(text).not.toContain('kcal');
  expect(findAll(tree, (p) => p.accessibilityLabel === 'Training energy for the last 1 day, up to 1,255 kJ.').length).toBeGreaterThan(0);
  expect(findAll(tree, (p) => p.ceiling === '1,255').length).toBeGreaterThan(0);
});
