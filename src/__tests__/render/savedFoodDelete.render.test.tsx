// PHASE4_ROWS.md row 31, round 1385: a saved dish removed on My dishes (src/app/food/saved.tsx)
// stays gone once the server has deleted it. One the server refuses used to vanish until
// the next refresh brought it back with no word; it now comes back at once with an error
// toast, and one queued offline that the server refuses later comes back when the queue
// flushes. fetch is mocked as the saved-food endpoints; the data layer and queue are real.
import SavedFoodsScreen from '@/app/food/saved';
import { useToastStore } from '@/components/display/toastStore';
import { useFoodStore } from '@/lib/data/foodStore';
import { hydrateSavedFoods } from '@/lib/data/hooks';
import en from '@/lib/i18n/locales/en.json';
import { flush, pendingCount, setQueueAccount, __resetForTests } from '@/lib/offline/queue';
import { act, findAll, renderScreen, unmountAll } from './helpers';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
  useFocusEffect: (cb: () => void) => jest.requireActual<typeof import('react')>('react').useEffect(cb, [cb]),
  usePathname: () => '/food/saved',
}));

const DISH_ID = '44444444-4444-4444-8444-444444444444';
const ROW = { id: DISH_ID, food_name: 'Oats', calories: 300, protein: 28, carbs: 40, fat: 8, fibre: 0, serving_size: 250 };
let onServer: boolean;
let refuse: boolean;
let gone: boolean;
let offline: boolean;

beforeEach(async () => {
  await __resetForTests();
  await setQueueAccount('user-a');
  onServer = true;
  refuse = false;
  gone = false;
  offline = false;
  useFoodStore.setState({ savedFoods: [] });
  useToastStore.getState().dismiss();
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn(async (url: string, init: RequestInit) => {
    if (init.method === 'DELETE' && new URL(url).pathname === `/api/food/saved/${DISH_ID}`) {
      if (offline) throw new TypeError('Network request failed');
      if (gone) {
        onServer = false;
        return { ok: false, status: 404, json: async () => ({ data: null, error: { message: 'not found' } }) };
      }
      if (refuse) return { ok: false, status: 403, json: async () => ({ data: null, error: { message: 'forbidden' } }) };
      onServer = false;
      return { ok: true, status: 200, json: async () => ({ data: { deleted: true }, error: null }) };
    }
    return { ok: true, status: 200, json: async () => ({ data: onServer ? [ROW] : [], error: null }) };
  });
});
afterEach(unmountAll);

const dishShown = () => useFoodStore.getState().savedFoods.some((f) => f.id === DISH_ID);

/** My dishes with Oats read from the server, then Oats removed. */
async function removeOats() {
  const tree = renderScreen(<SavedFoodsScreen />);
  await act(() => hydrateSavedFoods());
  expect(dishShown()).toBe(true);
  const row = findAll(tree, (p) => typeof p.onDelete === 'function')[0];
  await act(async () => {
    (row.props.onDelete as () => void)();
    await new Promise((r) => setImmediate(r));
  });
}

test('a removed dish stays gone after the saved foods are read again', async () => {
  await removeOats();
  await act(() => hydrateSavedFoods());

  expect(dishShown()).toBe(false);
  expect(useToastStore.getState().current?.message).toBe(en.food.savedRemoved);
});

test('a remove the server answers 404 counts as deleted: the dish stays gone, with no error', async () => {
  gone = true;
  await removeOats();
  await act(() => hydrateSavedFoods());

  expect(dishShown()).toBe(false);
  expect(useToastStore.getState().current?.message).toBe(en.food.savedRemoved);
});

test('a remove the server refuses brings the dish back and says so', async () => {
  refuse = true;
  await removeOats();

  expect(dishShown()).toBe(true);
  expect(useToastStore.getState().current?.message).toBe(en.preferences.food.saveFailed);
});

test('a remove queued offline that the server refuses on flush brings the dish back and says so', async () => {
  offline = true;
  await removeOats();
  expect(dishShown()).toBe(false);
  expect(pendingCount()).toBe(1);

  offline = false;
  refuse = true;
  await act(async () => {
    await flush();
    await new Promise((r) => setImmediate(r));
  });

  expect(pendingCount()).toBe(0);
  expect(useToastStore.getState().current?.message).toBe(en.offlineQueue.discarded_one);
  expect(dishShown()).toBe(true);
});
