// Row 31, round 1367: a saved food created or deleted with no connection reaches the
// server once it is back, as a logged meal does. fetch is mocked as the saved-food
// endpoints (backend/internal/food); secure-store is the in-memory jest mock.
import { useToastStore } from '@/components/display/toastStore';
import { useFoodStore } from '@/lib/data/foodStore';
import { saveFood, unsaveFood } from '@/lib/data/mutations';
import { flush, __resetForTests } from '@/lib/offline/queue';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

const SERVER_ID = '22222222-2222-4222-8222-222222222222';
const DISH = { name: 'Stew', servingG: 100, calories: 120, protein: 9, carbs: 10, fat: 4 };

type Call = { method: string; path: string };
let online: boolean;
let expired: boolean;
let calls: Call[];

const settle = () => new Promise((r) => setImmediate(r));
const sent = (method: string) => calls.filter((c) => c.method === method);
const saved = () => useFoodStore.getState().savedFoods;

beforeEach(async () => {
  online = false;
  expired = false;
  calls = [];
  await __resetForTests();
  useToastStore.getState().dismiss();
  useFoodStore.setState({ savedFoods: [] });
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn(async (url: string, init: RequestInit) => {
    calls.push({ method: String(init.method), path: new URL(url).pathname });
    if (expired) return { ok: false, status: 401, json: async () => ({ data: null, error: 'unauthorized' }) };
    if (!online) throw new TypeError('Network request failed');
    const body = init.body ? JSON.parse(String(init.body)) : {};
    const answer = init.method === 'DELETE' ? { deleted: true } : { fibre: 0, ...body, id: SERVER_ID };
    return { ok: true, status: 200, json: async () => ({ data: answer, error: null }) };
  });
});
afterEach(() => jest.restoreAllMocks());

const reconnect = async () => {
  online = true;
  calls = [];
  await flush();
  await settle();
};

test('a dish saved offline is created once the connection is back', async () => {
  saveFood(DISH);
  await settle();
  await reconnect();

  expect(sent('POST')).toEqual([{ method: 'POST', path: '/api/food/saved' }]);
  expect(saved().map((f) => f.id)).toEqual([SERVER_ID]);
});

test('a dish removed offline is deleted once the connection is back', async () => {
  useFoodStore.setState({ savedFoods: [{ id: SERVER_ID, ...DISH }] });
  unsaveFood(SERVER_ID);
  await settle();
  await reconnect();

  expect(sent('DELETE')).toEqual([{ method: 'DELETE', path: `/api/food/saved/${SERVER_ID}` }]);
  expect(saved()).toEqual([]);
});

test('a dish saved and removed while offline sends nothing', async () => {
  saveFood(DISH);
  await settle();
  unsaveFood(saved()[0].id);
  await settle();
  await reconnect();

  expect(calls).toEqual([]);
  expect(saved()).toEqual([]);
});

// Round 1562: a create that met an expired session was dropped, untold, after the
// custom food screen had said it was saved. It is kept, and the user is asked to sign in.
test('a dish saved with an expired session is kept, the user is asked to sign in, and it is created later', async () => {
  expired = true;
  saveFood(DISH);
  await settle();
  expect(useToastStore.getState().current?.message).toBe('Your session ended. Sign in again to continue.');

  expired = false;
  await reconnect();
  expect(sent('POST')).toEqual([{ method: 'POST', path: '/api/food/saved' }]);
  expect(saved().map((f) => f.id)).toEqual([SERVER_ID]);
});
