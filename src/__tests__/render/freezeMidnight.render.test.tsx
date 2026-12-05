/**
 * @jest-environment ./src/__tests__/mocks/timeZoneEnvironment.js
 * @jest-environment-options {"timeZone": "Australia/Adelaide", "customExportConditions": ["require", "react-native"]}
 */
// PHASE4_ROWS.md row 31: the freeze sheet left open past local midnight offers Done for
// the new day. The server freezes only today, the day after the last workout, so Done
// follows the day the sheet is on now, not the day it opened. Mounts the real sheet over
// the real store with a fake clock and timers, in Adelaide; @/lib/api and AppState are mocked.
import { AppState } from 'react-native';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import FreezeScreen from '@/app/gym/freeze';
import { useGymStore } from '@/lib/data/gymStore';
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

const pass = (ms: number) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });

async function openAt2350(lastGymDate: string) {
  mockLastGymDate = lastGymDate;
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <FreezeScreen />
    </SafeAreaProvider>,
  );
  await pass(0);
  return () => findAll(tree, (p) => typeof p.onDone === 'function')[0].props.doneDisabled;
}

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 10, 30, 23, 50) });
  jest.spyOn(AppState, 'addEventListener').mockReturnValue({ remove: () => undefined } as never);
  useGymStore.getState().reset();
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

test('Done turns off at midnight when the streak breaks while the sheet is open', async () => {
  const doneDisabled = await openAt2350('2026-11-29');
  expect(doneDisabled()).toBe(false);
  await pass(11 * 60_000);
  expect(doneDisabled()).toBe(true);
});

test('Done turns on at midnight when the last workout becomes yesterday', async () => {
  const doneDisabled = await openAt2350('2026-11-30');
  expect(doneDisabled()).toBe(true);
  await pass(11 * 60_000);
  expect(doneDisabled()).toBe(false);
});
