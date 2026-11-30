/**
 * @jest-environment ./src/__tests__/mocks/timeZoneEnvironment.js
 * @jest-environment-options {"timeZone": "Australia/Adelaide"}
 */
// PHASE4_ROWS.md row 31: while the notification settings cannot be read, a daily run
// schedules nothing and saves no day key, so the next foreground tries again. Fake
// clock in Adelaide, mocked AppState, device.ts and food log read; the Keychain is a map.
import { runDailySchedule, startDailySchedule } from './daily';
import { applySchedule, notificationPermission } from './device';
import { scheduleNotifications } from './schedule';
import { DEFAULT_NOTIFICATION_SETTINGS, type NotificationSettings } from './types';
import { hydrateNotificationSettings, useSettingsStore } from '@/lib/settings/store';

const ZONE = 'Australia/Adelaide';
const SETTINGS_KEY = 'lume.notificationSettings';
const DAY_KEY = 'lume.notificationDayKey';
// 09:00 and 10:00 on 28 Nov in Adelaide (UTC+10:30 in summer), still 27 Nov in UTC.
const LAUNCH = '2026-11-27T22:30:00Z';
const LATER = '2026-11-27T23:30:00Z';
const NEXT_DAY = '2026-11-28T22:30:00Z';
const SAVED: NotificationSettings = {
  ...DEFAULT_NOTIFICATION_SETTINGS,
  enabled: { meal_reminder: false, workout_reminder: true, streak_at_risk: false, weekly_summary: true },
};

type Listener = (state: string) => void;
const mockListeners: Listener[] = [];
const mockKeychain = new Map<string, string>();
let mockLocked = false;

jest.mock('react-native', () => ({
  AppState: {
    addEventListener: jest.fn((_event: string, listener: Listener) => {
      mockListeners.push(listener);
      return { remove: () => mockListeners.splice(mockListeners.indexOf(listener), 1) };
    }),
  },
}));
jest.mock('expo-secure-store', () => ({
  getItemAsync: async (key: string) => {
    if (mockLocked) throw new Error('keychain locked');
    return mockKeychain.get(key) ?? null;
  },
  setItemAsync: async (key: string, value: string) => void mockKeychain.set(key, value),
  deleteItemAsync: async (key: string) => void mockKeychain.delete(key),
}));
jest.mock('./device', () => ({
  notificationPermission: jest.fn(),
  applySchedule: jest.fn(async () => undefined),
}));
jest.mock('@/lib/data/hooks', () => ({ fetchWeekLogs: jest.fn(async () => []) }));

const schedule = jest.mocked(applySchedule);
const planned = (iso: string, settings: NotificationSettings) => scheduleNotifications(new Date(iso), ZONE, settings, {});

let stop: () => void = () => undefined;

async function launch(iso: string) {
  jest.setSystemTime(new Date(iso));
  stop = startDailySchedule();
  await runDailySchedule(); // joins the run startDailySchedule began
}

async function foreground(iso: string) {
  jest.setSystemTime(new Date(iso));
  mockListeners.forEach((l) => l('active'));
  await runDailySchedule();
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  jest.mocked(notificationPermission).mockResolvedValue(true);
  useSettingsStore.getState().reset();
  mockKeychain.clear();
  mockKeychain.set(SETTINGS_KEY, JSON.stringify(SAVED));
  mockLocked = false;
});

afterEach(() => {
  stop();
  jest.useRealTimers();
});

test('a failed read schedules nothing and saves no day key', async () => {
  mockLocked = true;
  await launch(LAUNCH);
  await foreground(LATER);
  expect(schedule).not.toHaveBeenCalled();
  expect(mockKeychain.has(DAY_KEY)).toBe(false);
});

test('a good read on the next foreground that day schedules only the enabled reminders', async () => {
  mockLocked = true;
  await launch(LAUNCH);
  mockLocked = false;
  await foreground(LATER);
  expect(schedule.mock.calls).toEqual([[planned(LATER, SAVED)]]);
  expect(new Set(schedule.mock.calls[0][0].map((n) => n.category))).toEqual(
    new Set(['workout_reminder', 'weekly_summary']),
  );
  expect(mockKeychain.get(DAY_KEY)).toBe('2026-11-28');
});

test('a reminder turned off is never scheduled, through failed and good reads on two days', async () => {
  mockLocked = true;
  await launch(LAUNCH);
  mockLocked = false;
  await foreground(LATER);
  mockLocked = true;
  await foreground(NEXT_DAY);
  mockLocked = false;
  await foreground(NEXT_DAY);
  const categories = schedule.mock.calls.flatMap(([items]) => items.map((n) => n.category));
  expect(schedule).toHaveBeenCalledTimes(2);
  expect(categories).not.toContain('meal_reminder');
  expect(categories).not.toContain('streak_at_risk');
  expect(mockKeychain.get(DAY_KEY)).toBe('2026-11-29');
});

test('a failed read on a new day keeps the day key of the last good run', async () => {
  await launch(LAUNCH);
  mockLocked = true;
  await foreground(NEXT_DAY);
  expect(schedule).toHaveBeenCalledTimes(1);
  expect(mockKeychain.get(DAY_KEY)).toBe('2026-11-28');
});

test.each([
  ['the saved settings', JSON.stringify(SAVED), SAVED],
  ['the defaults when nothing is saved', null, DEFAULT_NOTIFICATION_SETTINGS],
  ['the defaults when what is saved is corrupt', '{not json', DEFAULT_NOTIFICATION_SETTINGS],
])('a good read schedules %s once a day', async (_label, raw, settings) => {
  mockKeychain.clear();
  if (raw !== null) mockKeychain.set(SETTINGS_KEY, raw);
  await launch(LAUNCH);
  await foreground(LATER);
  expect(schedule.mock.calls).toEqual([[planned(LAUNCH, settings)]]);
  expect(mockKeychain.get(DAY_KEY)).toBe('2026-11-28');
});

test('the read answers whether the settings are known', async () => {
  mockLocked = true;
  await expect(hydrateNotificationSettings()).resolves.toBe(false);
  mockLocked = false;
  await expect(hydrateNotificationSettings()).resolves.toBe(true);
});

test('a sign-out during the read schedules nothing', async () => {
  jest.setSystemTime(new Date(LAUNCH));
  const run = runDailySchedule();
  useSettingsStore.getState().reset();
  await run;
  expect(schedule).not.toHaveBeenCalled();
  expect(mockKeychain.has(DAY_KEY)).toBe(false);
});
