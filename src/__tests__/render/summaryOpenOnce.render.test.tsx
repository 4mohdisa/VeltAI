// PHASE4_ROWS.md row 31, round 1638: Summary (src/app/(tabs)/index.tsx) pushed its detail screen on
// every tap, so a quick second tap on the Macros card or the streak line stacked the same screen twice.
// It now opens once per visit, as the Food and Gym tabs do. Round 676: the Workouts, This week and
// Energy balance cards and the Profile button did the same from inside their own components.
// Setup as dashboardSummary.render.test.tsx.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import DashboardScreen from '@/app/(tabs)/index';
import { useFoodStore } from '@/lib/data/foodStore';
import { useGymStore } from '@/lib/data/gymStore';
import { todayISO } from '@/lib/data/mappers';
import en from '@/lib/i18n/locales/en.json';
import { act, findAll, renderScreen } from './helpers';

jest.mock('@/components/display', () => ({
  ...jest.requireActual('@/components/display'),
  Skeleton: () => null,
}));
jest.mock('@/components/display/StreakFlame', () => ({
  StreakFlame: () => null,
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const json = (data: unknown) => Promise.resolve({ ok: true, status: 200, json: async () => ({ data, error: null }) });
const STREAK = { current_streak: 11, longest_streak: 11, total_days: 11, last_gym_date: todayISO(), freeze_used: false, last_freeze_date: null };
const settle = () => act(async () => void (await new Promise((r) => setImmediate(r))));

beforeEach(() => {
  useGymStore.getState().reset();
  useFoodStore.getState().reset();
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn((url: string) =>
    json(url.includes('/api/gym/streak') ? STREAK : url.includes('/api/energy-balance/week') ? { days: [] } : []),
  );
});

test.each([
  ['the Macros card', en.dashboard.macrosCardLabel, '/dashboard/nutrition'],
  ['the streak line', '11 day streak', '/gym/streak'],
  ['the Workouts card', en.dashboard.workouts, '/dashboard/training'],
  ['the This week card', en.dashboard.weekCardLabel, '/dashboard/week'],
  ['the Energy balance card', en.dashboard.energyBalance.label, '/energy'],
  ['the Profile button', 'Profile and settings', '/profile'],
])('two quick taps on %s open its screen once', async (_name, label, href) => {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <DashboardScreen />
    </SafeAreaProvider>,
  );
  await settle();
  await settle();
  // The Workouts card's label goes on to its counts, so the label is matched from the start.
  const target = findAll(
    tree,
    (p) => typeof p.accessibilityLabel === 'string' && p.accessibilityLabel.startsWith(label) && typeof p.onPress === 'function',
  )[0];

  act(() => {
    (target.props.onPress as () => void)();
    (target.props.onPress as () => void)();
  });

  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith(href);
});
