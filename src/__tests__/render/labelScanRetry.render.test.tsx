// PHASE4_ROWS.md row 25: a label scan whose first POST times out is never saved
// twice. The real screen, API client and offline queue run; only fetch
// (foodServerMock.ts), the camera and the AI consent answer are mocked.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';
import { router } from 'expo-router';

import LabelScanScreen from '@/app/food/label-scan';
import { useToastStore } from '@/components/display/toastStore';
import { useFoodStore } from '@/lib/data/foodStore';
import { flush, pendingCount, queuedWrites, __resetForTests } from '@/lib/offline/queue';
import en from '@/lib/i18n/locales/en.json';
import { answerOnce, installFoodServer, PAST_DEADLINE_MS, type FoodServer } from './foodServerMock';
import { act, buttonWithTitle, findAll, renderScreen } from './helpers';

// CaptureGuidanceOverlay reads useSafeAreaInsets, so the tree needs a provider with metrics.
const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

jest.mock('@/lib/ai/consent', () => ({ hasAiConsent: jest.fn(() => Promise.resolve(true)) }));
// No base64 from the camera opens the empty review without calling the API.
jest.mock('expo-camera', () =>
  jest.requireActual<typeof import('./cameraMock')>('./cameraMock').cameraMock(() => jest.fn(async () => ({}))),
);

let server: FoodServer;

beforeEach(async () => {
  jest.useFakeTimers();
  await __resetForTests();
  useFoodStore.getState().reset();
  useToastStore.getState().dismiss();
  jest.mocked(router.replace).mockClear();
  server = installFoodServer();
});
afterEach(() => jest.useRealTimers());

/** Capture a label, type its name, calories and macros, then save it. */
async function saveLabel() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <LabelScanScreen />
    </SafeAreaProvider>,
  );
  await act(async () => {
    (findAll(tree, (p) => p.accessibilityLabel === 'Capture label')[0].props.onPress as () => void)();
    await jest.advanceTimersByTimeAsync(0);
  });
  const type = (label: string, text: string) =>
    act(() => (findAll(tree, (p) => p.accessibilityLabel === label)[0].props.onChangeText as (v: string) => void)(text));
  type('Food name', 'Muesli');
  type('Calories per serving', '180');
  type(en.labelScan.protein, '12,5');
  type(en.labelScan.carbs, '0');
  type(en.labelScan.fat, '0');
  await act(async () => {
    (buttonWithTitle(tree, en.labelScan.saveButton)!.props.onPress as () => void)();
    await jest.advanceTimersByTimeAsync(0);
  });
}

const advance = (ms: number) => act(async () => void (await jest.advanceTimersByTimeAsync(ms)));
const replay = () => act(async () => void (await flush()));
const toast = () => useToastStore.getState().current?.message;
const localItems = () => useFoodStore.getState().meals.flatMap((m) => m.items).filter((it) => it.name === 'Muesli');

test('the first POST times out after the server saved it: the retry leaves one saved food', async () => {
  server.mode = 'savedThenHangs';
  await saveLabel();
  await advance(PAST_DEADLINE_MS);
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
  await saveLabel();
  expect(server.posts).toHaveLength(1);
  expect(pendingCount()).toBe(1);
  expect(toast()).toBe(en.labelScan.savedOffline);
  expect(localItems()[0].queueKey).toBe(server.posts[0].key);

  await replay(); // still no signal
  expect(pendingCount()).toBe(1);

  server.mode = 'ok';
  await replay();
  await replay();
  expect(server.posts).toHaveLength(3); // the save, the failed replay, the one that landed
  expect(new Set(server.posts.map((p) => p.key)).size).toBe(1);
  expect(server.saved.size).toBe(1);
  expect(pendingCount()).toBe(0);
});

test('a normal save posts once, keyed, with the label body, and returns to the Food tab', async () => {
  await saveLabel();
  expect(server.posts).toEqual([
    {
      path: '/api/food/logs',
      key: expect.any(String),
      body: expect.objectContaining({
        date: useFoodStore.getState().selectedDate,
        food_name: 'Muesli',
        quantity: 100,
        unit: 'g',
        calories: 180,
        protein: 12.5,
        source: 'label_scan',
      }),
    },
  ]);
  expect(pendingCount()).toBe(0);
  expect(localItems()).toHaveLength(1);
  expect(toast()).toBe(en.labelScan.saved);
  expect(router.replace).toHaveBeenCalledWith('/(tabs)/food');
});

test('an expired session queues it once, asks to sign in, returns to the Food tab, and one replay saves it', async () => {
  server.mode = 'expired';
  await saveLabel();
  expect(server.posts).toHaveLength(1);
  expect(queuedWrites('/api/food/logs').map((m) => m.idempotencyKey)).toEqual([server.posts[0].key]);
  expect(localItems().map((it) => it.queueKey)).toEqual([server.posts[0].key]);
  expect(useToastStore.getState().current).toMatchObject({ message: en.onboarding.sessionExpired, tone: 'info' });
  expect(router.replace).toHaveBeenCalledWith('/(tabs)/food');

  server.mode = 'ok';
  await replay();
  await replay();
  expect(server.posts).toHaveLength(2);
  expect(server.posts[1]).toEqual(server.posts[0]);
  expect(server.saved.size).toBe(1);
  expect(pendingCount()).toBe(0);
  expect(localItems()).toHaveLength(1);
});

test.each([400, 403, 422])('a %i is still refused: not queued, no row, and the review stays open', async (status) => {
  answerOnce(status);
  await saveLabel();
  expect(pendingCount()).toBe(0);
  expect(localItems()).toEqual([]);
  expect(toast()).toBe(en.labelScan.saveFailed);
  expect(router.replace).not.toHaveBeenCalled();
});

test('a 500 keeps its current behaviour: queued as a transient failure', async () => {
  answerOnce(500);
  await saveLabel();
  expect(pendingCount()).toBe(1);
  expect(toast()).toBe(en.labelScan.savedOffline);
});
