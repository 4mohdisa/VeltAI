// Row 31: Gym history (src/app/gym/history.tsx). Opening it with sessions already held runs
// the gym read again. The read in flight used to swap the held sessions for a skeleton.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import GymHistoryScreen from '@/app/gym/history';
import { useGymStore } from '@/lib/data/gymStore';
import en from '@/lib/i18n/locales/en.json';
import { act, findAll, renderScreen } from './helpers';

const mockListSessions = jest.fn();
jest.mock('@/lib/api', () => ({
  api: {
    gym: {
      listSessions: (...args: unknown[]) => mockListSessions(...args),
      streak: async () => ({ current_streak: 0, longest_streak: 0, last_gym_date: null, freeze_used: false, last_freeze_date: null, total_days: 0 }),
    },
  },
}));
jest.mock('@/components/display/LoadingSkeleton', () => ({ SkeletonList: () => null }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const NOTE = 'Heavy squats';

beforeEach(() => {
  useGymStore.getState().reset();
  mockListSessions.mockReset();
});

const render = () =>
  renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <GymHistoryScreen />
    </SafeAreaProvider>,
  );

test('a read in flight over held sessions keeps them shown, and after a 400 too', async () => {
  useGymStore.setState({ sessions: [{ id: 's1', date: 'Today', day: '2026-12-09', durationMin: 45, effort: null, notes: NOTE }] });
  let reject: (e: Error) => void = () => undefined;
  mockListSessions.mockReturnValue(new Promise((_, r) => (reject = r)));
  const tree = render();
  // Was 0: the skeleton stood in for the session until the read ended.
  expect(findAll(tree, (p) => p.children === NOTE).length).toBeGreaterThan(0);
  await act(async () => {
    reject(Object.assign(new Error('Bad request'), { status: 400 }));
  });
  expect(findAll(tree, (p) => p.children === NOTE).length).toBeGreaterThan(0);
});

test('a first read with nothing held still shows the loading state, not the empty copy', () => {
  mockListSessions.mockReturnValue(new Promise(() => undefined));
  const tree = render();
  expect(findAll(tree, (p) => p.children === 'No sessions yet')).toHaveLength(0);
});

test('a failed read over held sessions shows the load failure with Try again above them', async () => {
  useGymStore.setState({ sessions: [{ id: 's1', date: 'Today', day: '2026-12-09', durationMin: 45, effort: null, notes: NOTE }] });
  mockListSessions.mockRejectedValue(Object.assign(new Error('Bad request'), { status: 400 }));
  const tree = render();
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });

  expect(findAll(tree, (p) => p.children === en.gym.loadFailed).length > 0).toBe(true);
  expect(findAll(tree, (p) => p.accessibilityLabel === en.common.tryAgain && typeof p.onPress === 'function').length > 0).toBe(true);
  expect(findAll(tree, (p) => p.children === NOTE).length > 0).toBe(true);
});
