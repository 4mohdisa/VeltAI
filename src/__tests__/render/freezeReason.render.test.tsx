// Row 31, round 1531: when Done is off because the last workout was not yesterday (a day
// already trained, or a broken streak), the sheet says why; when Done is on it says
// nothing extra. Mounts the real sheet over the real store, with @/lib/api mocked.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import FreezeScreen from '@/app/gym/freeze';
import { addDays } from '@/lib/date/localDate';
import { useGymStore } from '@/lib/data/gymStore';
import { todayISO } from '@/lib/data/mappers';
import en from '@/lib/i18n/locales/en.json';
import { act, allText, renderScreen } from './helpers';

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

async function sheetText(lastGymDate: string) {
  mockLastGymDate = lastGymDate;
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <FreezeScreen />
    </SafeAreaProvider>,
  );
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
  return allText(tree);
}

beforeEach(() => {
  useGymStore.getState().reset();
});

test.each([
  ['a day already trained', 0],
  ['a broken streak', -2],
])('with %s, a caption says why Done is off', async (_, offset) => {
  expect(await sheetText(addDays(todayISO(), offset))).toContain(en.gym.freeze.notYesterday);
});

test('the day after the last workout shows no caption', async () => {
  const text = await sheetText(addDays(todayISO(), -1));
  expect(text).not.toContain(en.gym.freeze.notYesterday);
  expect(text).not.toContain(en.gymStreak.noFreezes);
});
