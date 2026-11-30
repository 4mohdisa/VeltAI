// PHASE4_ROWS.md row 31: when one account directly replaces another, what was loaded for
// the first leaves the shared stores and its late reads are dropped. Real stores and queue.
import { useFoodStore } from '@/lib/data/foodStore';
import { useGymStore } from '@/lib/data/gymStore';
import { readInSession, storeInSession } from '@/lib/data/session';
import { useUserStore } from '@/lib/data/userStore';
import { setQueueAccount } from '@/lib/offline/queue';
import { useSettingsStore } from '@/lib/settings/store';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

const GOALS = { calories: 3333, protein: 1, carbs: 1, fat: 1, fibre: 1 };
const DAY = '2026-11-29';

const shown = () => ({
  meals: useFoodStore.getState().byDate[DAY],
  gymDays: useGymStore.getState().streak.totalGymDays,
  name: useUserStore.getState().profile.name,
  goals: useSettingsStore.getState().serverGoals,
});

/** Loads the account's data the way the hydrators do. */
const load = (name: string) =>
  storeInSession(Promise.resolve(name), (answer) => {
    useFoodStore.getState().setDayMeals(DAY, []);
    useGymStore.setState((s) => ({ streak: { ...s.streak, totalGymDays: 12 } }));
    useUserStore.getState().setProfile({ name: answer });
    useSettingsStore.setState({ serverGoals: GOALS });
  });

const LOADED = { meals: [], gymDays: 12, name: 'A', goals: GOALS };

function heldRead() {
  let answer: (name: string) => void = () => undefined;
  const request = new Promise<string>((resolve) => {
    answer = resolve;
  });
  return { request, answer };
}

let empty: ReturnType<typeof shown>;

beforeEach(async () => {
  await setQueueAccount(null);
  useFoodStore.getState().reset();
  useGymStore.getState().reset();
  useUserStore.getState().resetProfile();
  useSettingsStore.getState().reset();
  empty = shown();
  await setQueueAccount('user-a');
  await load('A');
  expect(shown()).toEqual(LOADED);
});

test('what was loaded for A is gone once B has signed in, with no read in between', async () => {
  await setQueueAccount('user-b');
  expect(shown()).toEqual(empty);
});

test('a read of B after the switch is kept, without what A loaded', async () => {
  await setQueueAccount('user-b');
  await storeInSession(Promise.resolve('B'), (name) => useUserStore.getState().setProfile({ name }));
  expect(shown()).toEqual({ ...empty, name: 'B' });
});

test('a late read for A is dropped', async () => {
  const { request, answer } = heldRead();
  const storing = storeInSession(request, (name) => useUserStore.getState().setProfile({ name }));
  const reading = readInSession(request, () => true).catch((e: Error) => e.message);
  await setQueueAccount('user-b');
  answer('late A');
  expect(await storing).toBe(false);
  expect(await reading).toBe('the account changed');
  expect(shown()).toEqual(empty);
});

test('a second sign-in of the same account clears nothing', async () => {
  await setQueueAccount('user-a');
  expect(shown()).toEqual(LOADED);
});

test('what was entered signed out stays for the account that signs in', async () => {
  await setQueueAccount(null);
  useUserStore.getState().setProfile({ name: 'entered signed out' });
  await setQueueAccount('user-b');
  expect(shown().name).toBe('entered signed out');
});
