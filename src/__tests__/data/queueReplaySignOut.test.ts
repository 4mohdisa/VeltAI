// PHASE4_ROWS.md row 31: the user signs out while a write is on the wire. A replayed
// entry waits for the same account, and nothing that was to follow the write goes out
// under another. Real queue, mutations, store and API client; fetch is mocked (foodServerMock.ts), secure-store is
// the in-memory jest mock.
import { resetAllStores } from '@/lib/auth/resetRegistry';
import { useFoodStore } from '@/lib/data/foodStore';
import { deleteFoodItem, editFoodItem, logMeal, savePlan } from '@/lib/data/mutations';
import { useUserStore } from '@/lib/data/userStore';
import { useToastStore } from '@/components/display/toastStore';
import { __resetForTests, amendQueued, enqueue, flush, pendingCount, queuedWrites, runOrQueueSequence, setQueueAccount } from '@/lib/offline/queue';
import { useSettingsStore } from '@/lib/settings/store';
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
const landedAs = (id: string) => async () => ({ ok: true, status: 201, json: async () => ({ data: { id }, error: null }) });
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
  await answer(landedAs('row-1'));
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
  await answer(landedAs('row-1'));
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
  await answer(landedAs('s1'));
  expect(server.posts).toEqual([]);
  await setQueueAccount('user-a');
  await flush();
  expect(server.posts.map((p) => p.path)).toEqual([`${SESSIONS}/s1/complete`]);
});

describe('what was to follow a save on the wire', () => {
  const id = '88888888-8888-4888-8888-000000000002';
  const changes = [
    ['an edit', (localId: string) => editFoodItem(localId, { calories: 300 })],
    ['a delete', (localId: string) => deleteFoodItem(localId)],
  ] as const;

  test.each(changes)('%s is not sent or queued by another account', async (_name, change) => {
    const answer = holdNext();
    change(logMeal('Lunch', { name: 'Oats', quantityG: 100, calories: 200, protein: 10, carbs: 30, fat: 4 }));
    await settle();
    await signOut();
    await setQueueAccount('user-b');
    server.mode = 'down';
    await answer(landedAs(id));
    await settle();
    expect([server.patches, server.deletes, pendingCount()]).toEqual([[], [], 0]);
    expect(useFoodStore.getState().heldEdits[id]).toBeUndefined();
  });

  test.each(changes)('%s is sent when the same account is back', async (_name, change) => {
    const answer = holdNext();
    change(logMeal('Lunch', { name: 'Oats', quantityG: 100, calories: 200, protein: 10, carbs: 30, fat: 4 }));
    await settle();
    await signOut();
    await setQueueAccount('user-a');
    await answer(landedAs(id));
    await settle();
    expect(server.patches.length + server.deletes.length).toBe(1);
  });
});

test('a plan is not saved to the account that signed in while it was worked out', async () => {
  const answer = holdNext();
  const saving = savePlan({ goal: 'lose' });
  const failed = expect(saving).rejects.toThrow('the account changed');
  await settle();
  await signOut();
  await setQueueAccount('user-b');
  await answer(async () => ({ ok: true, status: 200, json: async () => ({ data: { completed: true, age: 30 }, error: null }) }));
  await failed;
  expect(fetchMock().mock.calls.filter(([, init]) => init.method === 'PUT')).toEqual([]);
});

test('a plan saved just before the sign-out is not shown to the next account', async () => {
  const before = useSettingsStore.getState();
  fetchMock().mockImplementationOnce(async () => ({ ok: true, status: 200, json: async () => ({ data: { completed: true, age: 30 }, error: null }) }));
  const answer = holdNext();
  const saving = savePlan({ goal: 'muscle' });
  await settle();
  await signOut();
  const { profile } = useUserStore.getState();
  await setQueueAccount('user-b');
  await answer(async () => ({ ok: true, status: 200, json: async () => ({ data: { calorie_target: 3333, protein_target: 1, carb_target: 1, fat_target: 1 }, error: null }) }));
  await saving;
  expect(useUserStore.getState().profile).toEqual(profile);
  expect(useSettingsStore.getState().serverGoals).toEqual(before.serverGoals);
});
