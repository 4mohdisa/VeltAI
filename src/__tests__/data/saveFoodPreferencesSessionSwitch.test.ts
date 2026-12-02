// PHASE4_ROWS.md row 31: saveFoodPreferences has one await, the PATCH itself, so that
// request is already on the wire when the session ends. It must not be sent again, must
// resolve false without throwing, and must leave the next session's profile alone, even
// when the same account signs back in. foodPreferences.test.ts covers a plain sign-out.
// Real queue, mutations and API client; fetch is mocked (foodServerMock.ts).
import { saveFoodPreferences } from '@/lib/data/mutations';
import { useUserStore } from '@/lib/data/userStore';
import { __resetForTests, setQueueAccount } from '@/lib/offline/queue';
import { resetAllStores } from '@/lib/auth/resetRegistry';
import { installFoodServer } from '../render/foodServerMock';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

const settle = () => new Promise((r) => setImmediate(r));
const fetchMock = () => globalThis.fetch as unknown as jest.Mock;
const patches = () => fetchMock().mock.calls.filter(([, init]) => init?.method === 'PATCH');
const saved = async () => ({
  ok: true,
  status: 200,
  json: async () => ({ data: { cuisines: ['western'], dietary_requirements: ['vegan'] }, error: null }),
});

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

test('the same account signing back in during the save is not shown its answer', async () => {
  const answer = holdNext();
  const saving = saveFoodPreferences({ cuisines: ['western'], dietary: ['vegan'] });
  await settle();
  await resetAllStores();
  await setQueueAccount(null);
  await setQueueAccount('user-a');
  const { profile } = useUserStore.getState();
  await answer(saved);
  await expect(saving).resolves.toBe(false);
  expect(patches()).toHaveLength(1);
  expect(useUserStore.getState().profile).toEqual(profile);
});

test('a PATCH answered after a direct switch to another account sends nothing to B', async () => {
  const answer = holdNext();
  const saving = saveFoodPreferences({ cuisines: ['western'], dietary: ['vegan'] });
  await settle();
  await setQueueAccount('user-b');
  const { profile } = useUserStore.getState();
  await answer(saved);
  await expect(saving).resolves.toBe(false);
  expect(patches()).toHaveLength(1);
  expect(useUserStore.getState().profile).toEqual(profile);
});

test('a save that fails after the switch resolves quietly and is not sent again', async () => {
  const answer = holdNext();
  const saving = saveFoodPreferences({ dietary: ['vegan'] });
  await settle();
  await setQueueAccount('user-b');
  const { profile } = useUserStore.getState();
  await answer(() => Promise.reject(new TypeError('Network request failed')));
  await expect(saving).resolves.toBe(false);
  expect(patches()).toHaveLength(1);
  expect(useUserStore.getState().profile).toEqual(profile);
});
