// Row 31, round 1358: a streak freeze is spent only once the server has frozen today.
// The server refuses a covered day or a broken streak, and nothing rebuilds a frozen
// day from the server, so a refused freeze must leave no freeze on this device and
// say so. A second tap while the first runs sends nothing. Mounts the real sheet
// (src/app/gym/freeze.tsx) over the real store, with @/lib/api mocked.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import FreezeScreen from '@/app/gym/freeze';
import { useToastStore } from '@/components/display/toastStore';
import { useGymStore } from '@/lib/data/gymStore';
import { todayISO } from '@/lib/data/mappers';
import en from '@/lib/i18n/locales/en.json';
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

const settle = async () => {
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
};

async function renderSheet() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <FreezeScreen />
    </SafeAreaProvider>,
  );
  await settle();
  const [sheet] = findAll(tree, (p) => typeof p.onDone === 'function');
  return () => (sheet.props.onDone as () => void)();
}

beforeEach(() => {
  jest.clearAllMocks();
  useGymStore.getState().reset();
  useToastStore.getState().dismiss();
});

test('a refused freeze spends nothing, marks no day and says it failed', async () => {
  mockFreeze.mockRejectedValue(new Error('already covered today'));
  const done = await renderSheet();
  act(() => done());
  await settle();

  expect(useGymStore.getState().frozenDates).toEqual([]);
  expect(useGymStore.getState().streak.freezesAvailable).toBe(1);
  expect(useToastStore.getState().current).toMatchObject({ message: en.gym.freeze.failed, tone: 'error' });
  expect(router.back).not.toHaveBeenCalled();
});

test('a second tap while the freeze runs sends nothing; the landed freeze marks today', async () => {
  let answer: () => void = () => undefined;
  mockFreeze.mockImplementation(() => new Promise<void>((resolve) => (answer = resolve)));
  const done = await renderSheet();
  act(() => {
    done();
    done();
  });
  answer();
  await settle();

  expect(mockFreeze).toHaveBeenCalledTimes(1);
  expect(useGymStore.getState().frozenDates).toEqual([todayISO()]);
  expect(useToastStore.getState().current).toMatchObject({ message: en.gym.freeze.applied, tone: 'success' });
  expect(router.back).toHaveBeenCalledTimes(1);
});
