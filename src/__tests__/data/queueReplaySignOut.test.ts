// PHASE4_ROWS.md row 31: the user signs out while a replay is on the wire. The entry
// waits for the same account, and nothing more of it goes out under another. Real queue,
// mutations, store and API client; fetch is mocked (foodServerMock.ts), secure-store is
// the in-memory jest mock.
import { resetAllStores } from '@/lib/auth/resetRegistry';
import { useFoodStore } from '@/lib/data/foodStore';
import { editFoodItem } from '@/lib/data/mutations';
import { useToastStore } from '@/components/display/toastStore';
import { __resetForTests, amendQueued, enqueue, flush, pendingCount, queuedWrites, runOrQueueSequence, setQueueAccount } from '@/lib/offline/queue';
import { installFoodServer, type FoodServer } from '../render/foodServerMock';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

const CONFIRM = '/api/scan/confirm';
const SESSIONS = '/api/gym/sessions';

let server: FoodServer;
const settle = () => new Promise((r) => setImmediate(r));
const fetchMock = () => globalThis.fetch as unknown as jest.Mock;
const lost = () => Promise.reject(new TypeError('Network request failed'));
const refused = async () => ({ ok: false, status: 422, json: async () => ({ data: null, error: 'bad' }) });

/** Hold the next request until the returned function answers it. */
function holdNext(): (reply: () => Promise<unknown>) => Promise<unknown> {
  let answer: (reply: Promise<unknown>) => void = () => undefined;
  fetchMock().mockImplementationOnce(() => new Promise((resolve) => (answer = resolve)));
  return (reply) => {
    answer(reply());
    return settle();
  };
}
async function signOut() {
  await resetAllStores();
  await setQueueAccount(null);
}

beforeEach(async () => {
  await __resetForTests();
  useFoodStore.getState().reset();
  useToastStore.getState().dismiss();
  server = installFoodServer();
  await setQueueAccount('user-a');
});

test('an edit whose replay then gets no answer is kept', async () => {
  const id = '88888888-8888-4888-8888-000000000001';
  server.mode = 'down';
  editFoodItem(id, { calories: 300 });
  await settle();
  server.mode = 'ok';
  const answer = holdNext();
  void flush();
  await settle();
  await signOut();
  await answer(lost);
  await setQueueAccount('user-a');
  expect(queuedWrites('/api/food/logs/{id}').map((m) => m.body)).toEqual([{ calories: 300 }]);
});

test('a save refused after the sign-out is refused, with its message, to the same account', async () => {
  await enqueue('/api/food/logs', { food_name: 'Oats' });
  const answer = holdNext();
  void flush();
  await settle();
  await signOut();
  await answer(refused);
  expect(useToastStore.getState().current).toBeNull();
  await setQueueAccount('user-a');
  expect(pendingCount()).toBe(1);
});

test('a save that lands after the sign-out is not sent again', async () => {
  await enqueue('/api/food/logs', { food_name: 'Oats' });
  const answer = holdNext();
  void flush();
  await settle();
  await signOut();
  await answer(async () => ({ ok: true, status: 201, json: async () => ({ data: { id: 'row-1' }, error: null }) }));
  await setQueueAccount('user-a');
  expect(await flush()).toEqual({ flushed: 1, remaining: 0 });
  expect(server.posts).toEqual([]);
});

test('a scan confirm that lands after the sign-out still has its edit sent', async () => {
  const m = await enqueue(CONFIRM, { food_name: 'Pasta', calories: 200 });
  await amendQueued(m.idempotencyKey, { calories: 300 });
  const answer = holdNext();
  void flush();
  await settle();
  await signOut();
  await answer(async () => ({ ok: true, status: 201, json: async () => ({ data: { id: 'row-1' }, error: null }) }));
  await setQueueAccount('user-a');
  await flush();
  await settle();
  expect(server.patches).toEqual([{ calories: 300 }]);
});

test('the steps of a workout wait for its own account', async () => {
  server.mode = 'down';
  await runOrQueueSequence(SESSIONS, { date: '2026-11-30' }, [{ path: `${SESSIONS}/{id}/complete`, body: {} }]);
  server.mode = 'ok';
  server.posts.length = 0;
  const answer = holdNext();
  void flush();
  await settle();
  await signOut();
  await answer(async () => ({ ok: true, status: 201, json: async () => ({ data: { id: 's1' }, error: null }) }));
  expect(server.posts).toEqual([]);
  await setQueueAccount('user-a');
  await flush();
  expect(server.posts.map((p) => p.path)).toEqual([`${SESSIONS}/s1/complete`]);
});
