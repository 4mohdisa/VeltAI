// PHASE4_ROWS.md row 25: a quick add whose first POST times out is never saved
// twice. The real screen, API client and offline queue run; only fetch is mocked
// (foodServerMock.ts).
import { router } from 'expo-router';

import QuickAddScreen from '@/app/food/quick-add';
import { useToastStore } from '@/components/display/toastStore';
import { useFoodStore } from '@/lib/data/foodStore';
import en from '@/lib/i18n/locales/en.json';
import { flush, pendingCount, __resetForTests } from '@/lib/offline/queue';
import { installFoodServer, PAST_DEADLINE_MS, type FoodServer } from './foodServerMock';
import { act, buttonWithTitle, renderScreen } from './helpers';

let server: FoodServer;

beforeEach(async () => {
  jest.useFakeTimers();
  await __resetForTests();
  useFoodStore.getState().reset();
  server = installFoodServer();
});
afterEach(() => jest.useRealTimers());

async function quickAdd() {
  const tree = renderScreen(<QuickAddScreen />);
  await act(async () => {
    (buttonWithTitle(tree, 'Add 250 kcal')!.props.onPress as () => void)();
    await jest.advanceTimersByTimeAsync(PAST_DEADLINE_MS);
  });
}

const replay = () => act(async () => void (await flush()));
const localItems = () => useFoodStore.getState().meals.flatMap((m) => m.items).filter((it) => it.name === 'Quick add');

test('the first POST times out after the server saved it: the retry leaves one saved food', async () => {
  server.mode = 'savedThenHangs';
  await quickAdd();
  expect(server.saved.size).toBe(1);
  expect(pendingCount()).toBe(1);

  server.mode = 'ok';
  await replay();

  expect(server.posts).toHaveLength(2);
  expect(server.saved.size).toBe(1);
  expect(server.posts[0].key).toBeTruthy();
  expect(server.posts[1]).toEqual(server.posts[0]);
  expect(pendingCount()).toBe(0);
  expect(localItems()).toHaveLength(1);
});

test('a failed POST is queued once, and neither a failed nor a later flush queues it again', async () => {
  server.mode = 'down';
  await quickAdd();
  expect(server.posts).toHaveLength(1);
  expect(pendingCount()).toBe(1);
  expect(localItems()[0].queueKey).toBe(server.posts[0].key);
  expect(useToastStore.getState().current).toMatchObject({
    message: en.food.quickAddOffline.replace('{{calories}}', '250 kcal'),
    tone: 'success',
  });

  await replay(); // still no signal
  expect(pendingCount()).toBe(1);

  server.mode = 'ok';
  await replay();
  await replay();
  expect(server.posts).toHaveLength(3); // the tap, the failed replay, the one that landed
  expect(new Set(server.posts.map((p) => p.key)).size).toBe(1);
  expect(server.saved.size).toBe(1);
  expect(pendingCount()).toBe(0);
});

test('a save that works posts once, keyed, with the quick add body, and queues nothing', async () => {
  await quickAdd();
  expect(server.posts).toEqual([
    {
      path: '/api/food/logs',
      key: expect.any(String),
      body: {
        date: useFoodStore.getState().selectedDate,
        meal_type: expect.any(String),
        food_name: 'Quick add',
        calories: 250,
        source: 'quick_add',
      },
    },
  ]);
  expect(pendingCount()).toBe(0);
  expect(localItems()).toHaveLength(1);
});

test('an expired session queues it once, asks to sign in, closes the sheet, and one replay saves it', async () => {
  server.mode = 'expired';
  jest.mocked(router.back).mockClear();
  await quickAdd();
  expect(pendingCount()).toBe(1);
  expect(localItems()[0].queueKey).toBe(server.posts[0].key);
  expect(useToastStore.getState().current).toMatchObject({ message: en.onboarding.sessionExpired, tone: 'info' });
  expect(router.back).toHaveBeenCalledTimes(1);

  server.mode = 'ok';
  await replay();
  await replay();
  expect(server.posts).toHaveLength(2);
  expect(server.posts[1]).toEqual(server.posts[0]);
  expect(pendingCount()).toBe(0);
  expect(localItems()).toHaveLength(1);
});

test('a permanent rejection is not queued and adds no local row', async () => {
  server.mode = 'rejects';
  await quickAdd();
  expect(server.posts).toHaveLength(1);
  expect(pendingCount()).toBe(0);
  expect(localItems()).toHaveLength(0);
});
