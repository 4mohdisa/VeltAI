// PHASE4_ROWS.md row 31: a read answered after its user signed out, or after another
// account signed in, reaches no shared store, and one that fails then is no error. The food log's own read is in
// foodLogSignOut.test.ts. Real stores, API client and queue; fetch is mocked,
// secure-store is the in-memory jest mock.
import { resetAllStores } from '@/lib/auth/resetRegistry';
import { useFoodStore } from '@/lib/data/foodStore';
import { useGymStore } from '@/lib/data/gymStore';
import {
  hydrateFoodPreferences,
  hydrateGoals,
  hydrateGym,
  hydrateProfile,
  hydrateSavedFoods,
  hydrateSubscription,
  refetchSubscription,
} from '@/lib/data/hooks';
import { useUserStore } from '@/lib/data/userStore';
import { __resetForTests, setQueueAccount } from '@/lib/offline/queue';
import { useSettingsStore } from '@/lib/settings/store';

(globalThis as { __DEV__?: boolean }).__DEV__ = false;

const ANSWERS: [path: string, data: unknown][] = [
  ['/api/gym/sessions', [{ id: 'g1', date: '2026-11-29', name: 'Push', duration_minutes: 45, notes: null }]],
  ['/api/gym/streak', { current_streak: 9, longest_streak: 9, last_gym_date: '2026-11-29', freeze_used: false, last_freeze_date: null, total_days: 12 }],
  ['/api/food/saved', [{ id: 's1', food_name: 'Oats', quantity: 100, unit: 'g', calories: 200, protein: 10, carbs: 30, fat: 4 }]],
  ['/api/onboarding/preferences', { cuisines: ['western'], dietary_requirements: ['halal'] }],
  ['/api/onboarding', { completed: true, age: 41, weight: 91, weight_unit: 'kg' }],
  ['/api/goals', { calorie_target: 3333, protein_target: 1, carb_target: 1, fat_target: 1, weight_goal: 'gain', activity_level: 'very_active' }],
  ['/api/subscription', { tier: 'pro', status: 'active', is_active: true }],
  ['/api/profile', { id: 'u1', display_name: 'Private Person', email: 'private@example.com', avatar_url: null }],
];

const READS: [name: string, read: () => Promise<void>, shown: () => unknown][] = [
  ['hydrateGym', hydrateGym, () => [useGymStore.getState().sessions.map((s) => s.id), useGymStore.getState().streak.current]],
  ['hydrateSavedFoods', hydrateSavedFoods, () => useFoodStore.getState().savedFoods.map((f) => f.name)],
  ['hydrateFoodPreferences', hydrateFoodPreferences, () => useUserStore.getState().profile],
  ['hydrateGoals', hydrateGoals, () => [useSettingsStore.getState().serverGoals, useUserStore.getState().profile]],
  ['refetchSubscription', refetchSubscription, () => useSettingsStore.getState().serverEntitlement],
  ['hydrateSubscription', hydrateSubscription, () => useSettingsStore.getState().serverEntitlement],
  ['hydrateProfile', hydrateProfile, () => useUserStore.getState().profile],
];

/** The requests on the wire, held until `answerAll`. */
let held: (() => void)[];
let status: number;
const settle = () => new Promise((r) => setImmediate(r));

async function onWire(): Promise<void> {
  await settle();
  expect(held.length).toBeGreaterThan(0);
}
async function answerAll(read: Promise<void>): Promise<void> {
  held.splice(0).forEach((answer) => answer());
  await read;
}

beforeEach(async () => {
  await resetAllStores();
  await __resetForTests();
  await setQueueAccount('user-a');
  held = [];
  status = 200;
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn((url: string) => {
    const data = ANSWERS.find(([path]) => new URL(url).pathname.startsWith(path))?.[1];
    return new Promise((resolve) =>
      held.push(() => resolve({ ok: status === 200, status, json: async () => ({ data, error: status === 200 ? null : 'failed' }) })),
    );
  });
});

describe.each(READS)('%s', (_name, read, shown) => {
  test('answered for the signed in account is shown', async () => {
    const before = shown();
    const reading = read();
    await onWire();
    await answerAll(reading);
    expect(shown()).not.toEqual(before);
  });

  test.each([
    ['a sign-out', {}],
    ['an expired session', { keepOnboarding: true }],
  ])('answered after %s is dropped', async (_case, purge) => {
    const reading = read();
    await onWire();
    await resetAllStores(purge);
    const before = shown();
    await answerAll(reading);
    expect(shown()).toEqual(before);
  });

  test('answered after another account signed in is dropped', async () => {
    const reading = read();
    await onWire();
    await resetAllStores();
    await setQueueAccount(null);
    await setQueueAccount('user-b');
    const before = shown();
    await answerAll(reading);
    expect(shown()).toEqual(before);
  });

  test('refused with a 401 after another account signed in is no error', async () => {
    status = 401;
    const reading = read();
    await onWire();
    await resetAllStores();
    await setQueueAccount(null);
    await setQueueAccount('user-b');
    await expect(answerAll(reading)).resolves.toBeUndefined();
  });
});

test('a read refused with a 401 for the signed in account is an error', async () => {
  status = 401;
  const reading = hydrateGoals();
  const refused = expect(reading).rejects.toMatchObject({ status: 401 });
  await onWire();
  held.splice(0).forEach((answer) => answer());
  await refused;
});
