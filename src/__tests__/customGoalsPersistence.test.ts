/// <reference types="jest" />
// Phase 4 follow-up 2e: custom goal targets, the "set by the user" flag and the goal mode are
// saved on the device per account (src/lib/settings/store.ts) and brought back when that
// account is signed in (dropOtherAccount in src/lib/data/session.ts). Before, they lived in
// memory only and a restart put the recommendation back.
import { resetAllStores } from '@/lib/auth/resetRegistry';
import '@/lib/data/session';
import { setQueueAccount } from '@/lib/offline/queue';
import { hydrateCustomGoals, useSettingsStore } from '@/lib/settings/store';
import * as secureStoreMock from './mocks/expoSecureStore';

const KEY_A = 'lume.customGoals.user-a';
const KEY_B = 'lume.customGoals.user-b';
const settings = () => useSettingsStore.getState();
const saved = async (key: string) => JSON.parse((await secureStoreMock.getItemAsync(key)) ?? 'null') as unknown;
const settle = () => new Promise((r) => setImmediate(r));
const signIn = async (account: string) => {
  await setQueueAccount(account);
  await settle();
};

/** The app started again: a new copy of every module, over what this device's Keychain holds. */
async function relaunch(account: string, key: string): Promise<ReturnType<typeof useSettingsStore.getState>> {
  const kept = await secureStoreMock.getItemAsync(key);
  let fresh!: typeof import('@/lib/settings/store');
  let keychain!: typeof secureStoreMock;
  jest.isolateModules(() => {
    keychain = jest.requireActual<typeof secureStoreMock>('./mocks/expoSecureStore');
    fresh = jest.requireActual<typeof import('@/lib/settings/store')>('@/lib/settings/store');
  });
  if (kept != null) await keychain.setItemAsync(key, kept);
  await fresh.hydrateCustomGoals(account);
  return fresh.useSettingsStore.getState();
}

// Signed out with nothing kept. The queue's own test reset is not used: it would drop the
// session helper's subscription, which is what brings the saved targets back.
beforeEach(async () => {
  await setQueueAccount(null);
  await resetAllStores();
  secureStoreMock.__reset();
});

test('a custom change is saved under the signed in account, with the mode', async () => {
  await signIn('user-a');
  settings().setGoalMode('custom');
  settings().setCustomGoals({ calories: 2500, protein: 200 });
  await settle();

  expect(await saved(KEY_A)).toEqual({ mode: 'custom', goals: { ...settings().customGoals, calories: 2500, protein: 200 } });
});

test('nothing is saved while nobody is signed in', async () => {
  settings().setCustomGoals({ calories: 2500 });
  await settle();

  expect(await saved('lume.customGoals.undefined')).toBeNull();
  expect(await saved(KEY_A)).toBeNull();
});

test('after a restart the saved targets, flag and mode come back', async () => {
  await signIn('user-a');
  settings().setGoalMode('custom');
  settings().setCustomGoals({ calories: 2500, protein: 200 });
  await settle();

  const after = await relaunch('user-a', KEY_A);

  // Was mode 'ai' with the recommendation: nothing was kept on the device.
  expect(after.goalMode).toBe('custom');
  expect(after.customGoalsSet).toBe(true);
  expect(after.customGoals).toMatchObject({ calories: 2500, protein: 200 });
});

test('an unreadable saved value leaves the recommendation', async () => {
  await secureStoreMock.setItemAsync(KEY_A, '{"mode":"custom","goals":{"calories":"lots"}}');
  await hydrateCustomGoals('user-a');

  expect(settings().goalMode).toBe('ai');
  expect(settings().customGoalsSet).toBe(false);
});

test('sign-out deletes the saved targets, so the same account starts from the recommendation', async () => {
  await signIn('user-a');
  settings().setCustomGoals({ calories: 2500 });
  await settle();
  expect(await saved(KEY_A)).not.toBeNull();

  await setQueueAccount(null);
  await resetAllStores();
  await settle();
  expect(await saved(KEY_A)).toBeNull();

  await signIn('user-a');
  expect(settings().customGoalsSet).toBe(false);
  expect(settings().customGoals.calories).not.toBe(2500);
});

test('Reset to recommended deletes the saved targets', async () => {
  await signIn('user-a');
  settings().setGoalMode('custom');
  settings().setCustomGoals({ calories: 2500 });
  await settle();
  expect(await saved(KEY_A)).not.toBeNull();

  settings().resetGoalsToAi();
  await settle();

  expect(await saved(KEY_A)).toBeNull();
  expect((await relaunch('user-a', KEY_A)).customGoalsSet).toBe(false);
});

test('a second account never sees or inherits the first account\'s targets', async () => {
  await signIn('user-a');
  settings().setGoalMode('custom');
  settings().setCustomGoals({ calories: 2500 });
  await settle();

  await signIn('user-b');
  expect(settings().goalMode).toBe('ai');
  expect(settings().customGoalsSet).toBe(false);
  expect(settings().customGoals.calories).not.toBe(2500);

  settings().setCustomGoals({ calories: 1900 });
  await settle();
  expect(await saved(KEY_B)).toMatchObject({ goals: { calories: 1900 } });
  expect(await saved(KEY_A)).toBeNull();
});

test('each account gets back only what it saved', async () => {
  await secureStoreMock.setItemAsync(KEY_A, JSON.stringify({ mode: 'custom', goals: { calories: 2500, protein: 200, carbs: 250, fat: 70, fibre: 30 } }));

  await signIn('user-b');
  expect(settings().customGoalsSet).toBe(false);

  await setQueueAccount(null);
  await signIn('user-a');
  expect(settings().goalMode).toBe('custom');
  expect(settings().customGoals.calories).toBe(2500);
});
