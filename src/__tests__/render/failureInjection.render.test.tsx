// PHASE4_ROWS.md row 24: the Food tab with its real data hook, against a broken
// backend. Only fetch fails; each failure must end in the load error the screen
// already has, never a crash, a spinner that stays or "No meals yet".
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import FoodLogScreen from '@/app/(tabs)/food';
import { useFoodStore } from '@/lib/data/foodStore';
import { todayISO } from '@/lib/data/mappers';
import { enqueue, __resetForTests } from '@/lib/offline/queue';
import { act, findAll, renderScreen } from './helpers';

jest.mock('@/lib/design/reduceMotion', () => ({ useReduceMotion: jest.fn(() => true) }));
jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null, SkeletonList: () => null }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const LOAD_ERROR = "We couldn't load today's food log. Check your connection and try again.";
/** Longer than the 15 second request deadline and every retry backoff. */
const PAST_EVERY_DEADLINE_MS = 20_000;

const reply = (status: number, body: unknown) => Promise.resolve({ ok: status < 400, status, json: async () => body });
const setFetch = (impl: () => Promise<unknown>) => {
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn(impl);
};

async function renderFoodTab() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <FoodLogScreen />
    </SafeAreaProvider>,
  );
  await act(async () => {
    await jest.advanceTimersByTimeAsync(PAST_EVERY_DEADLINE_MS);
  });
  return tree;
}
const hasText = (tree: Awaited<ReturnType<typeof renderFoodTab>>, text: string) =>
  findAll(tree, (p) => p.children === text).length > 0;

beforeEach(() => {
  jest.useFakeTimers();
  useFoodStore.getState().reset();
  useFoodStore.setState({ byDate: {}, meals: [] });
});
afterEach(() => jest.useRealTimers());

test.each([
  ['the backend is down', () => Promise.reject(new TypeError('Network request failed'))],
  ['the network hangs past the deadline', () => new Promise(() => {})],
  ['the server answers 500', () => reply(500, { data: null, error: 'boom' })],
  ['the session has expired', () => reply(401, { data: null, error: 'unauthorized' })],
  ['the body is cut off', () => Promise.resolve({ ok: true, status: 200, json: () => Promise.reject(new SyntaxError('cut off')) })],
  ['the body is null', () => reply(200, null)],
  ['the envelope has no data', () => reply(200, {})],
  ['the data is null where a list belongs', () => reply(200, { data: null, error: null })],
])('%s: the Food tab shows its load error', async (_name, impl) => {
  setFetch(impl);
  const tree = await renderFoodTab();
  expect(hasText(tree, LOAD_ERROR)).toBe(true);
  expect(hasText(tree, 'No meals yet')).toBe(false);
});

test('an empty day from a healthy backend is the empty state, not an error', async () => {
  setFetch(() => reply(200, { data: [], error: null }));
  const tree = await renderFoodTab();
  expect(hasText(tree, LOAD_ERROR)).toBe(false);
  expect(hasText(tree, 'No meals yet')).toBe(true);
});

test('a food still in the offline queue shows on the Food tab while the backend is down', async () => {
  await enqueue('/api/food/logs', { date: todayISO(), meal_type: 'Lunch', food_name: 'Queued muesli', calories: 180 });
  setFetch(() => Promise.reject(new TypeError('Network request failed')));
  const tree = await renderFoodTab();
  expect(hasText(tree, 'Queued muesli')).toBe(true);
  expect(hasText(tree, 'No meals yet')).toBe(false);
  await __resetForTests();
});
