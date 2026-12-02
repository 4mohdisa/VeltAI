// PHASE4_ROWS.md row 31: an edit's PATCH still on the wire when another account signs in
// directly (no sign-out) is answered for the account that made it. The answer, a 409 included,
// must not reach the next account's store or show it a message, and the edit must not be sent,
// queued or read again. foodOfflineEdit covers a sign-out first, and a 409 in one account.
// Real store, queue and API client; fetch is mocked (foodServerMock.ts).
import { useToastStore } from '@/components/display/toastStore';
import { useFoodStore } from '@/lib/data/foodStore';
import { hydrateFoodLog } from '@/lib/data/hooks';
import { editFoodItem } from '@/lib/data/mutations';
import { __resetForTests, pendingCount, setQueueAccount } from '@/lib/offline/queue';
import { installFoodServer, type FoodServer } from '../render/foodServerMock';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

const DAY = '2026-11-30';
const ID = '33333333-3333-4333-8333-000000000001';

let server: FoodServer;
const settle = () => new Promise((r) => setImmediate(r));
const fetchMock = () => globalThis.fetch as unknown as jest.Mock;
const calls = (method: string) => fetchMock().mock.calls.filter(([, init]) => init?.method === method);

/** Hold the next request until the returned function lets the server answer it. */
function holdNext(): () => Promise<unknown> {
  const serve = fetchMock().getMockImplementation()!;
  let release: () => void = () => undefined;
  fetchMock().mockImplementationOnce(
    (...request: unknown[]) => new Promise((resolve) => (release = () => resolve(serve(...request)))),
  );
  return () => {
    release();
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

test.each([
  { answer: 'success', meanwhile: () => undefined },
  // Another device changed the row, so the server refuses A's version.
  { answer: 'a 409', meanwhile: () => Object.assign(server.rows[0], { protein: 20, version: '9' }) },
])("an edit's PATCH answered with $answer after a direct switch to another account changes nothing for B", async ({ meanwhile }) => {
  const answer = holdNext();
  editFoodItem(ID, { calories: 300 });
  await settle();
  await setQueueAccount('user-b');
  const { byDate, heldEdits, ownEdits } = useFoodStore.getState();
  const reads = calls('GET').length;

  meanwhile();
  await answer();
  expect(server.patches).toEqual([{ calories: 300, version: '1' }]);
  expect(calls('PATCH')).toHaveLength(1);
  expect(calls('GET')).toHaveLength(reads);
  expect(useFoodStore.getState()).toMatchObject({ byDate, heldEdits, ownEdits });
  expect(useToastStore.getState().current).toBeNull();
  expect(pendingCount()).toBe(0);
});
