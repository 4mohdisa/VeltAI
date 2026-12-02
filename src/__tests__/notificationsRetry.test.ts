// PHASE4_ROWS.md row 31: a reschedule that fails is retried on the next run, with no
// message to the user (the chosen behaviour). The real daily.ts and device.ts run against
// the in-memory expo-notifications device (mocks/expoNotifications.ts) on a fake clock:
// the day is marked only after a schedule lands, and a half-failed schedule whose rollback
// also fails leaves only Lume's own reminders, which the next run cancels.
import * as Notifications from 'expo-notifications';

import { resetAllStores } from '@/lib/auth/resetRegistry';
import { runDailySchedule } from '@/lib/notifications/daily';
import { REMINDER_PREFIX } from '@/lib/notifications/device';
import type { NotificationCategory } from '@/lib/notifications/types';
import { useSettingsStore } from '@/lib/settings/store';
import { getItem, STORAGE_KEYS } from '@/lib/storage/secureStore';

jest.mock('react-native', () => ({ AppState: { addEventListener: jest.fn(() => ({ remove: jest.fn() })) } }));
jest.mock('@/lib/notifications/pushToken', () => ({
  restorePushToken: jest.fn(async () => undefined),
  removePushToken: jest.fn(async () => undefined),
}));
jest.mock('@/lib/api', () => ({ deviceTimeZone: () => 'UTC' }));
jest.mock('@/lib/data/hooks', () => ({ fetchWeekLogs: jest.fn(async () => []) }));

const device = Notifications as typeof Notifications & { __reset: () => void };
const scheduleOnDevice = device.scheduleNotificationAsync;
const DAY = '2026-11-27';

const savedKey = () => getItem(STORAGE_KEYS.notificationDayKey);
const onDevice = async () => (await device.getAllScheduledNotificationsAsync()).map((r) => r.identifier).sort();

async function runAt(iso: string) {
  jest.setSystemTime(new Date(iso));
  await runDailySchedule();
}

let schedule: jest.SpyInstance;
let cancel: jest.SpyInstance;

beforeEach(async () => {
  jest.useFakeTimers();
  await resetAllStores();
  device.__reset();
  jest.spyOn(device, 'getPermissionsAsync').mockResolvedValue({ status: 'granted' } as Notifications.NotificationPermissionsStatus);
  schedule = jest.spyOn(device, 'scheduleNotificationAsync');
  cancel = jest.spyOn(device, 'cancelScheduledNotificationAsync');
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

test('a reschedule that fails once leaves the day unmarked, and the next run schedules it', async () => {
  schedule.mockRejectedValueOnce(new Error('no slot'));
  await runAt(`${DAY}T05:00:00Z`);
  expect(await savedKey()).toBeNull();
  expect(await onDevice()).toEqual([]);

  await runAt(`${DAY}T05:05:00Z`);
  expect(await savedKey()).toBe(DAY);
  expect((await onDevice()).length).toBeGreaterThan(0);
});

test('a reschedule that lands marks the day, and a later run that day schedules nothing', async () => {
  await runAt(`${DAY}T05:00:00Z`);
  expect(await savedKey()).toBe(DAY);
  const first = await onDevice();
  const calls = schedule.mock.calls.length;
  expect(first.length).toBeGreaterThan(0);

  await runAt(`${DAY}T11:00:00Z`);
  expect(schedule).toHaveBeenCalledTimes(calls);
  expect(await onDevice()).toEqual(first);
  expect(await savedKey()).toBe(DAY);
});

test('a half-failed schedule whose rollback also fails leaves nothing the next run cannot cancel', async () => {
  // The first reminder lands; the second fails, and so does cancelling the first.
  schedule.mockImplementationOnce((req: Parameters<typeof scheduleOnDevice>[0]) => {
    schedule.mockRejectedValueOnce(new Error('no slot'));
    cancel.mockRejectedValueOnce(new Error('cancel failed'));
    return scheduleOnDevice(req);
  });
  await runAt(`${DAY}T05:00:00Z`);
  const left = await onDevice();
  expect(await savedKey()).toBeNull();
  expect(left).toHaveLength(1);
  expect(left[0].startsWith(REMINDER_PREFIX)).toBe(true);

  // The left reminder's category is turned off, so the retry does not schedule it again.
  const category = left[0].slice(REMINDER_PREFIX.length).split('.')[0] as NotificationCategory;
  const { enabled } = useSettingsStore.getState().notifications;
  await useSettingsStore.getState().setNotifications({ enabled: { ...enabled, [category]: false } });
  schedule.mockClear();
  await runAt(`${DAY}T05:05:00Z`);
  const retried = schedule.mock.calls.map(([req]) => (req as { identifier: string }).identifier).sort();
  expect(retried.length).toBeGreaterThan(0);
  expect(await onDevice()).toEqual(retried);
  expect(await onDevice()).not.toContain(left[0]);
  expect(await savedKey()).toBe(DAY);
});
