// Row 31, round 1366: the server freezes only today, the day after the last workout
// (backend/internal/gym/gym.go freeze). It refuses a day already trained and a broken
// streak, so the sheet must not offer Done then. Mounts the real sheet over the real
// store, with @/lib/api mocked.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import FreezeScreen from '@/app/gym/freeze';
import { addDays } from '@/lib/date/localDate';
import { useGymStore } from '@/lib/data/gymStore';
import { todayISO } from '@/lib/data/mappers';
import { act, findAll, renderScreen } from './helpers';

let mockLastGymDate: string | null = null;
jest.mock('@/lib/api', () => ({
  api: {
    gym: {
      listSessions: async () => [],
      streak: async () => ({
        current_streak: 3,
        longest_streak: 9,
        last_gym_date: mockLastGymDate,
        freeze_used: false,
        last_freeze_date: null,
        total_days: 12,
      }),
      freeze: jest.fn(),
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

async function doneDisabled(lastGymDate: string) {
  mockLastGymDate = lastGymDate;
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <FreezeScreen />
    </SafeAreaProvider>,
  );
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
  const [sheet] = findAll(tree, (p) => typeof p.onDone === 'function');
  return sheet.props.doneDisabled;
}

beforeEach(() => {
  useGymStore.getState().reset();
});

test('Done is off on a day already trained', async () => {
  expect(await doneDisabled(todayISO())).toBe(true);
});

test('Done is off when the streak is already broken', async () => {
  expect(await doneDisabled(addDays(todayISO(), -2))).toBe(true);
});

test('Done is on the day after the last workout', async () => {
  expect(await doneDisabled(addDays(todayISO(), -1))).toBe(false);
});
