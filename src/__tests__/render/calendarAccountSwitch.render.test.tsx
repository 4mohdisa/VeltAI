// PHASE4_ROWS.md row 31: the food calendar (src/app/food/calendar.tsx) with a read landed and
// no days logged, then another account signs in. The last account's read must not count as
// held: the new account's month shows the skeleton until its own read lands. Mounts the real
// sheet, store, offline queue and API client; fetch is mocked.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import FoodCalendarScreen from '@/app/food/calendar';
import { useFoodStore } from '@/lib/data/foodStore';
import en from '@/lib/i18n/locales/en.json';
import { setQueueAccount } from '@/lib/offline/queue';
import { act, allText, findAll, renderScreen } from './helpers';

jest.mock('@/lib/design/reduceMotion', () => ({ useReduceMotion: jest.fn(() => true) }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const screen = () => (
  <SafeAreaProvider initialMetrics={METRICS}>
    <FoodCalendarScreen />
  </SafeAreaProvider>
);
const settle = () =>
  act(async () => {
    await new Promise((r) => setImmediate(r));
  });

test('after an account switch the month shows the skeleton until the new read lands', async () => {
  await act(() => setQueueAccount('user-a'));
  act(() => useFoodStore.setState({ byDate: {}, meals: [] }));
  let reads = 0;
  const open: ((answer: unknown) => void)[] = [];
  const empty = { ok: true, status: 200, json: async () => ({ data: [], error: null }) };
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn(() => {
    reads += 1;
    // The first account's read lands with no days; the next account's stays in flight.
    if (reads === 1) return Promise.resolve(empty);
    return new Promise((r) => open.push(r));
  });

  const tree = renderScreen(screen());
  await settle();
  expect(allText(tree)).toContain(en.calendar.jumpToToday);

  await act(() => setQueueAccount('user-b'));
  act(() => tree.update(screen())); // a fresh element, so React does not skip the render
  await settle();
  expect(reads).toBe(2);
  // Was the empty month: the first account's read still counted as held.
  expect(findAll(tree, (p) => p.rows === 4).length).toBeGreaterThan(0);
  expect(allText(tree)).not.toContain(en.calendar.jumpToToday);

  // The read lands, so the API client's request timer does not outlive the suite.
  open.forEach((land) => land(empty));
  await settle();
});
