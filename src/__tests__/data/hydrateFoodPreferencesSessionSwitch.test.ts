// PHASE4_ROWS.md row 31: hydrateFoodPreferences reads diet and cuisine through
// storeInSession, so an answer that comes after the session changed is dropped. Covers a
// direct switch to another account (no sign-out first) and the same account signing back
// in; signOutReads.test.ts covers a sign-out, then another account.
// Real stores, queue and API client; fetch is mocked (foodServerMock.ts).
import { hydrateFoodPreferences } from '@/lib/data/hooks';
import { useUserStore } from '@/lib/data/userStore';
import { __resetForTests, setQueueAccount } from '@/lib/offline/queue';
import { resetAllStores } from '@/lib/auth/resetRegistry';
import { installFoodServer } from '../render/foodServerMock';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

const settle = () => new Promise((r) => setImmediate(r));
const fetchMock = () => globalThis.fetch as unknown as jest.Mock;
const previousDiet = async () => ({
  ok: true,
  status: 200,
  json: async () => ({ data: { cuisines: ['western'], dietary_requirements: ['halal'] }, error: null }),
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
  await resetAllStores();
  await __resetForTests();
  installFoodServer();
  await setQueueAccount('user-a');
});

test('a read in flight across a switch to another account writes nothing to its profile', async () => {
  const answer = holdNext();
  const reading = hydrateFoodPreferences();
  await settle();
  await setQueueAccount('user-b');
  const { profile } = useUserStore.getState();
  await answer(previousDiet);
  await expect(reading).resolves.toBeUndefined();
  expect(useUserStore.getState().profile).toEqual(profile);
});

test('the same account signing back in during the read drops the old answer', async () => {
  const answer = holdNext();
  const reading = hydrateFoodPreferences();
  await settle();
  await resetAllStores();
  await setQueueAccount(null);
  await setQueueAccount('user-a');
  const { profile } = useUserStore.getState();
  await answer(previousDiet);
  await expect(reading).resolves.toBeUndefined();
  expect(useUserStore.getState().profile).toEqual(profile);
});
