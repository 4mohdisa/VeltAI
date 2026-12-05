// Row 31, round 1536: a streak freeze belongs to the account that asked for it. When
// another account signs in directly while A's freeze is still on its way, the late answer
// marks no day, spends no freeze, shows no toast and closes nothing for B. Mounts the real
// sheet (src/app/gym/freeze.tsx) over the real store and queue, with @/lib/api mocked.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import FreezeScreen from '@/app/gym/freeze';
import { useToastStore } from '@/components/display/toastStore';
import { useGymStore } from '@/lib/data/gymStore';
import { todayISO } from '@/lib/data/mappers';
import { setQueueAccount } from '@/lib/offline/queue';
import { act, findAll, renderScreen } from './helpers';

const mockFreeze = jest.fn();
jest.mock('@/lib/api', () => ({
  api: {
    gym: {
      listSessions: async () => [],
      streak: async () => ({
        current_streak: 3,
        longest_streak: 9,
        last_gym_date: null,
        freeze_used: false,
        last_freeze_date: null,
        total_days: 12,
      }),
      freeze: (...args: unknown[]) => mockFreeze(...args),
    },
  },
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), replace: jest.fn(), canGoBack: () => true },
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const settle = () =>
  act(async () => {
    await new Promise((r) => setImmediate(r));
  });

test("A's freeze answering after B signs in changes nothing for B", async () => {
  let answer: () => void = () => undefined;
  mockFreeze.mockImplementation(
    () => new Promise((resolve) => (answer = () => resolve({ last_freeze_date: todayISO() }))),
  );
  await setQueueAccount('user-a');
  useGymStore.getState().reset();
  useToastStore.getState().dismiss();
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <FreezeScreen />
    </SafeAreaProvider>,
  );
  await settle();
  const [sheet] = findAll(tree, (p) => typeof p.onDone === 'function');
  act(() => (sheet.props.onDone as () => void)());
  expect(mockFreeze).toHaveBeenCalledTimes(1);

  await act(() => setQueueAccount('user-b'));
  await settle();
  const freezesOfB = useGymStore.getState().streak.freezesAvailable;
  answer();
  await settle();

  expect(useGymStore.getState().frozenDates).toEqual([]);
  expect(useGymStore.getState().streak.freezesAvailable).toBe(freezesOfB);
  expect(useToastStore.getState().current).toBeNull();
  expect(router.back).not.toHaveBeenCalled();
  expect(router.replace).not.toHaveBeenCalled();
});
