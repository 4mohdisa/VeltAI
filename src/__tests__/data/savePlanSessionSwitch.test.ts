// PHASE4_ROWS.md row 31: savePlan reads the body metrics before it saves. A session that
// ends while that read is in flight, even one the same account starts again, or a read
// that then fails, must never send PUT /api/goals. queueReplaySignOut covers A -> B.
// Real queue, mutations and API client; fetch is mocked (foodServerMock.ts).
import { savePlan } from '@/lib/data/mutations';
import { __resetForTests, setQueueAccount } from '@/lib/offline/queue';
import { resetAllStores } from '@/lib/auth/resetRegistry';
import { installFoodServer } from '../render/foodServerMock';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

const settle = () => new Promise((r) => setImmediate(r));
const fetchMock = () => globalThis.fetch as unknown as jest.Mock;
const puts = () => fetchMock().mock.calls.filter(([, init]) => init?.method === 'PUT');
const metrics = async () => ({ ok: true, status: 200, json: async () => ({ data: { completed: true, age: 30 }, error: null }) });

/** Hold the next request until the returned function answers it. */
function holdNext(): (reply: () => Promise<unknown>) => Promise<unknown> {
  let answer: (reply: Promise<unknown>) => void = () => undefined;
  fetchMock().mockImplementationOnce(() => new Promise((resolve) => (answer = resolve)));
  return (reply) => {
    answer(reply());
    return settle();
  };
}

beforeEach(async () => {
  await __resetForTests();
  installFoodServer();
  await setQueueAccount('user-a');
});

test('the same account signing back in during the read gets no save', async () => {
  const answer = holdNext();
  const saving = savePlan({ goal: 'lose' });
  await settle();
  await resetAllStores();
  await setQueueAccount(null);
  await setQueueAccount('user-a');
  await answer(metrics);
  await expect(saving).resolves.toBe(false);
  expect(puts()).toEqual([]);
});

test('a read answered after a direct switch to another account sends no save', async () => {
  const answer = holdNext();
  const saving = savePlan({ goal: 'lose' });
  await settle();
  await setQueueAccount('user-b');
  await answer(metrics);
  await expect(saving).resolves.toBe(false);
  expect(puts()).toEqual([]);
});

test('a read that fails after the switch resolves quietly and sends no save', async () => {
  const answer = holdNext();
  const saving = savePlan({ goal: 'muscle' });
  await settle();
  await setQueueAccount('user-b');
  await answer(() => Promise.reject(new TypeError('Network request failed')));
  await expect(saving).resolves.toBe(false);
  expect(puts()).toEqual([]);
});
