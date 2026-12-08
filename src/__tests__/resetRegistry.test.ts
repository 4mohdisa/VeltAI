// Sign-out purge — asserts NO store retains user data after resetAllStores()
// (Phase 13 C4). Unsent writes wait in the offline queue for the same account only.
import { resetAllStores } from '@/lib/auth/resetRegistry';
import { useFoodStore } from '@/lib/data/foodStore';
import { useGymStore } from '@/lib/data/gymStore';
import { useUserStore } from '@/lib/data/userStore';
import { useSettingsStore } from '@/lib/settings/store';
import { useOnboardingStore } from '@/lib/stores/onboarding';
import { useFeatureUse } from '@/lib/feedback/featureUse';
import { __resetForTests, __resetMemoryForTests, enqueue, loadQueue, pendingCount, queuedWrites, setQueueAccount } from '@/lib/offline/queue';
import { track, pendingCount as analyticsPending, initAnalytics } from '@/lib/analytics';
import { getItem, setItem, STORAGE_KEYS } from '@/lib/storage/secureStore';
import * as Notifications from 'expo-notifications';
import { REMINDER_PREFIX } from '@/lib/notifications/device';
import { appleHealthProvider } from '@/lib/health/appleHealthProvider';

const reminder = (identifier: string) =>
  Notifications.scheduleNotificationAsync({ identifier, content: {}, trigger: null });
const scheduledIds = async () => (await Notifications.getAllScheduledNotificationsAsync()).map((r) => r.identifier);

beforeEach(() => __resetForTests());

test('sign-out clears every store, the unsent writes of nobody, and persisted keys', async () => {
  // Dirty every store with user data.
  useFoodStore.getState().logMeal('Lunch', { name: 'Secret meal', quantityG: 100, calories: 500, protein: 1, carbs: 1, fat: 1 }, 'manual');
  useGymStore.getState().logGymSession({ durationMin: 45 });
  useUserStore.getState().setProfile({ name: 'Private Person' });
  useSettingsStore.getState().setCustomGoals({ calories: 1234 });
  useSettingsStore.getState().setGoalMode('custom');
  useOnboardingStore.getState().setGoal('muscle');
  useOnboardingStore.getState().setMeasurements({ age: 41, weight_kg: 90 });
  await enqueue('/api/food/logs', { food_name: 'Queued' });

  await resetAllStores();

  // Food/gym back to seed — the dirtied entries are gone.
  const foods = useFoodStore.getState();
  expect(JSON.stringify(foods.meals)).not.toContain('Secret meal');
  const gym = useGymStore.getState();
  expect(gym.streak.gymLoggedToday).toBe(false);
  // Profile + settings back to defaults.
  expect(useUserStore.getState().profile.name).not.toBe('Private Person');
  expect(useSettingsStore.getState().goalMode).toBe('ai');
  expect(useSettingsStore.getState().customGoals.calories).not.toBe(1234);
  // Onboarding answers wiped.
  expect(useOnboardingStore.getState().goal).toBeNull();
  expect(useOnboardingStore.getState().age).toBeNull();
  // The logged meal's feature use is forgotten too.
  expect(useFeatureUse.getState().last).toBeNull();
  // Queued with no account id: dropped (in-memory + persisted).
  expect(pendingCount()).toBe(0);
  await loadQueue();
  expect(pendingCount()).toBe(0);
  // Persisted onboarding key removed.
  expect(await getItem('lume.onboarding')).toBeNull();
});

test('sign-out drops unsent analytics events (no cross-user attribution)', async () => {
  // Analytics is opt-in (2026-08-09), so there is nothing to drop until the
  // user has consented — grant it explicitly to reach the case under test.
  useSettingsStore.getState().setAnalyticsEnabled(true);
  track('food_logged', { method: 'manual' });
  track('scan_started');
  expect(analyticsPending()).toBe(2);

  await resetAllStores();

  // In-memory buffer gone…
  expect(analyticsPending()).toBe(0);
  // …and the persisted copy too: a fresh hydrate finds nothing to flush.
  await initAnalytics();
  expect(analyticsPending()).toBe(0);
});

// Opt-in makes the sign-out purge load-bearing in a way it was not before: the
// persisted key can now hold a '1', and carrying that to the next account on
// this device would collect from someone who was never asked.
test('sign-out clears the analytics consent so the next account is asked again', async () => {
  useSettingsStore.getState().setAnalyticsEnabled(true);
  expect(await getItem('lume.analyticsEnabled')).toBe('1');

  await resetAllStores();

  expect(await getItem('lume.analyticsEnabled')).toBeNull();
  expect(useSettingsStore.getState().analyticsEnabled).toBe(false);
  // A fresh launch on the next account must stay off without a new grant.
  await initAnalytics();
  expect(useSettingsStore.getState().analyticsEnabled).toBe(false);
  track('food_logged');
  expect(analyticsPending()).toBe(0);
});

test('sign-out forgets which Health kinds this account was asked for', async () => {
  const resetRequested = jest.spyOn(appleHealthProvider, 'resetRequested');
  try {
    await resetAllStores();
    expect(resetRequested).toHaveBeenCalledTimes(1);
  } finally {
    resetRequested.mockRestore();
  }
});

test('every store exposes a reset path (regression guard)', () => {
  expect(typeof useFoodStore.getState().reset).toBe('function');
  expect(typeof useGymStore.getState().reset).toBe('function');
  expect(typeof useUserStore.getState().resetProfile).toBe('function');
  expect(typeof useSettingsStore.getState().reset).toBe('function');
  expect(typeof useOnboardingStore.getState().reset).toBe('function');
});

test('sign-out cancels this account\'s reminders and leaves other notifications', async () => {
  await reminder(`${REMINDER_PREFIX}meal_reminder.Lunch.1`);
  await reminder('other-app-alarm');
  await resetAllStores();
  expect(await scheduledIds()).toEqual(['other-app-alarm']);
});

test('a failure clearing reminders does not stop the rest of sign-out', async () => {
  const read = jest.spyOn(Notifications, 'getAllScheduledNotificationsAsync').mockRejectedValueOnce(new Error('denied'));
  // The persisted keys are deleted after reminders are cleared, so this one shows sign-out went on.
  await setItem(STORAGE_KEYS.notificationDayKey, '2026-11-27');
  await expect(resetAllStores()).resolves.toBeUndefined();
  expect(read).toHaveBeenCalled();
  expect(await getItem(STORAGE_KEYS.notificationDayKey)).toBeNull();
  read.mockRestore();
});

describe.each([
  ['an expired session', { keepOnboarding: true }],
  ['a sign-out', {}],
])('an unsent food save after %s', (_name, purge) => {
  beforeEach(async () => {
    await setQueueAccount('user-a');
    await enqueue('/api/food/logs', { food_name: 'Queued' });
    await resetAllStores(purge);
    await setQueueAccount(null);
    __resetMemoryForTests();
    await loadQueue();
  });

  test('is not shown to anyone until the same account signs in again', async () => {
    expect([pendingCount(), queuedWrites('/api/food/logs')]).toEqual([0, []]);
    await setQueueAccount('user-a');
    expect(queuedWrites('/api/food/logs').map((m) => m.body)).toEqual([{ food_name: 'Queued' }]);
  });

  test('is removed from the device when another account signs in', async () => {
    await setQueueAccount('user-b');
    expect(pendingCount()).toBe(0);
    expect(await getItem('lume.offline.queue')).toBe('[]');
    await setQueueAccount(null);
    await setQueueAccount('user-a');
    expect(pendingCount()).toBe(0);
  });
});

test('a deleted account leaves no unsent write on the device', async () => {
  await setQueueAccount('user-a');
  await enqueue('/api/food/logs', { food_name: 'Queued' });
  await resetAllStores({ accountDeleted: true });
  expect(pendingCount()).toBe(0);
  expect(await getItem('lume.offline.queue')).toBe('[]');
});
