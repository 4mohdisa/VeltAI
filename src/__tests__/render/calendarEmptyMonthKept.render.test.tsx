/**
 * @jest-environment ./src/__tests__/mocks/timeZoneEnvironment.js
 * @jest-environment-options {"timeZone": "Australia/Adelaide", "customExportConditions": ["require", "react-native"]}
 */
// PHASE4_ROWS.md row 31: the food calendar (src/app/food/calendar.tsx) with a read landed and
// no days logged. The midnight read again used to swap that month for a skeleton, and a failed
// one for the full error screen, because "held" was "has dots". Mounts the real sheet, store
// and API client with a fake clock, in Adelaide; fetch and AppState are mocked.
import { AppState } from 'react-native';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import FoodCalendarScreen from '@/app/food/calendar';
import { useFoodStore } from '@/lib/data/foodStore';
import en from '@/lib/i18n/locales/en.json';
import { act, allText, findAll, renderScreen } from './helpers';

jest.mock('@/lib/design/reduceMotion', () => ({ useReduceMotion: jest.fn(() => true) }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

/** How the first read answers, and how the one after it does. */
let firstRead: 'empty' | 'hang';
let nextRead: 'hang' | 'fail';
let reads: number;
let tree: ReturnType<typeof renderScreen>;

const pass = (ms: number) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
const screen = () => (
  <SafeAreaProvider initialMetrics={METRICS}>
    <FoodCalendarScreen />
  </SafeAreaProvider>
);
const monthShown = () => allText(tree).includes(en.calendar.jumpToToday);
const skeleton = () => findAll(tree, (p) => p.rows === 4).length > 0;

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 10, 30, 23, 50) });
  jest.spyOn(AppState, 'addEventListener').mockReturnValue({ remove: () => undefined });
  useFoodStore.getState().reset();
  act(() => useFoodStore.setState({ byDate: {}, meals: [] }));
  reads = 0;
  firstRead = 'empty';
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn(() => {
    reads += 1;
    if (reads === 1 && firstRead === 'empty') return Promise.resolve({ ok: true, status: 200, json: async () => ({ data: [], error: null }) });
    if (reads === 1 || nextRead === 'hang') return new Promise(() => undefined);
    return Promise.resolve({ ok: false, status: 400, json: async () => ({ data: null, error: 'bad request' }) });
  });
});
afterEach(() => {
  act(() => tree.unmount());
  jest.restoreAllMocks();
  jest.useRealTimers();
});

async function openThenMidnight() {
  tree = renderScreen(screen());
  await pass(10);
  expect(monthShown()).toBe(true);
  await pass(10 * 60_000); // midnight: the dots are read again
  act(() => tree.update(screen())); // a fresh element, so React does not skip the render
  await pass(10);
  expect(reads).toBe(2);
}

test('a read again over an empty month already read keeps the month', async () => {
  nextRead = 'hang';
  await openThenMidnight();
  // Was the skeleton: no dots read as nothing held.
  expect(monthShown()).toBe(true);
  expect(skeleton()).toBe(false);
});

test('a failed read again over an empty month already read keeps it under a notice', async () => {
  nextRead = 'fail';
  await openThenMidnight();
  const text = allText(tree);
  // Was the full error screen in place of the month.
  expect(monthShown()).toBe(true);
  expect(text).toContain(en.calendar.loadFailedMessage);
  expect(text).not.toContain(en.calendar.loadFailedTitle);
});

test('during the first read, the dev seed dots do not count as held', async () => {
  act(() => useFoodStore.getState().reset()); // the dev seed: today's meals in the store
  expect(Object.keys(useFoodStore.getState().byDate).length).toBeGreaterThan(0);
  firstRead = 'hang';
  tree = renderScreen(screen());
  await pass(10);
  // Was the month with the seed's dot on today, as if a read had found it.
  expect(skeleton()).toBe(true);
  expect(monthShown()).toBe(false);
});
