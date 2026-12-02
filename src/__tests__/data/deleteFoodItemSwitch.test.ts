// PHASE4_ROWS.md row 31: a DELETE still on the wire when another account signs in directly
// (no sign-out) is answered for the account that made it, and shows the next account nothing.
// One worth another try is not kept: keepWrite drops a write once another account has signed
// in (queue.ts). foodOfflineDelete covers a sign-out first. Real store, queue and API client; fetch is
// mocked (foodServerMock.ts).
import { useToastStore } from '@/components/display/toastStore';
import { useFoodStore } from '@/lib/data/foodStore';
import { hydrateFoodLog } from '@/lib/data/hooks';
import { deleteFoodItem } from '@/lib/data/mutations';
import { __resetForTests, flush, pendingCount, setQueueAccount } from '@/lib/offline/queue';
import { installFoodServer, type FoodServer } from '../render/foodServerMock';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

const DAY = '2026-11-30';
const ID = '44444444-4444-4444-8444-000000000001';

let server: FoodServer;
const settle = () => new Promise((r) => setImmediate(r));
const fetchMock = () => globalThis.fetch as unknown as jest.Mock;
const deletesSent = () => fetchMock().mock.calls.filter(([, init]) => init?.method === 'DELETE').length;
const unavailable = () => ({ ok: false, status: 503, json: async () => ({ data: null, error: 'unavailable' }) });

/** Hold the next request until the returned function answers it: by the server, or with `reply`. */
function holdNext(): (reply?: () => unknown) => Promise<unknown> {
  const serve = fetchMock().getMockImplementation()!;
  let release: (reply?: () => unknown) => void = () => undefined;
  fetchMock().mockImplementationOnce(
    (...request: unknown[]) => new Promise((resolve) => (release = (reply) => resolve(reply ? reply() : serve(...request)))),
  );
  return (reply) => {
    release(reply);
    return settle();
  };
}

beforeEach(async () => {
  await __resetForTests();
  useFoodStore.getState().reset();
  useToastStore.getState().dismiss();
  server = installFoodServer();
  server.rows = [
    {
      id: ID,
      user_id: 'u1',
      date: DAY,
      meal_type: 'Lunch',
      food_name: 'Oats',
      brand: null,
      barcode: null,
      quantity: 100,
      unit: 'g',
      calories: 200,
      protein: 10,
      carbs: 30,
      fat: 4,
      fibre: 0,
      source: 'manual',
      created_at: `${DAY}T02:00:00Z`,
      version: '1',
    },
  ];
  await setQueueAccount('user-a');
  await hydrateFoodLog(DAY);
});

/** Delete as A, switch straight to B, then let `end` answer A's held DELETE. */
async function deleteThenSwitch(end: (answer: ReturnType<typeof holdNext>) => Promise<unknown>) {
  const answer = holdNext();
  deleteFoodItem(ID);
  await settle();
  await setQueueAccount('user-b');
  const { byDate, deletedIds } = useFoodStore.getState();
  await end(answer);
  expect(deletesSent()).toBe(1);
  expect(useFoodStore.getState()).toMatchObject({ byDate, deletedIds });
  expect(useToastStore.getState().current).toBeNull();
}

test.each([
  { answer: '200', end: (answer: ReturnType<typeof holdNext>) => answer() },
  {
    answer: '404',
    end: (answer: ReturnType<typeof holdNext>) => {
      server.rows = [];
      return answer();
    },
  },
  { answer: '503', end: (answer: ReturnType<typeof holdNext>) => answer(unavailable) },
])('a $answer for A after a direct switch shows B nothing, and nothing is kept or sent again', async ({ end }) => {
  await deleteThenSwitch(end);
  expect(pendingCount()).toBe(0);
  await flush();
  await setQueueAccount('user-a');
  expect(pendingCount()).toBe(0);
  await flush();
  expect(deletesSent()).toBe(1);
});
