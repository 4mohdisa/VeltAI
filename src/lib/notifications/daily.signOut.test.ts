/**
 * @jest-environment ./src/__tests__/mocks/timeZoneEnvironment.js
 * @jest-environment-options {"timeZone": "Australia/Adelaide"}
 */
// PHASE4_ROWS.md row 31, item 2d: a daily run stops when its session ends, so it neither
// schedules from the cleared settings nor saves the cleared day key, and goes again for an
// account that signs in meanwhile. Fake clock in Adelaide and the real sign-out purge;
// mocked AppState, device.ts, pushToken.ts and food log read; the Keychain is a map.
import { resetAllStores } from '@/lib/auth/resetRegistry';
import { fetchWeekLogs } from '@/lib/data/hooks';
import { setQueueAccount } from '@/lib/offline/queue';
import { useSettingsStore } from '@/lib/settings/store';
import { rescheduleToday, runDailySchedule } from './daily';
import { applySchedule, clearReminders, notificationPermission } from './device';
import { scheduleNotifications } from './schedule';
import { DEFAULT_NOTIFICATION_SETTINGS, type NotificationSettings } from './types';

const ZONE = 'Australia/Adelaide';
const SETTINGS_KEY = 'lume.notificationSettings';
const DAY_KEY = 'lume.notificationDayKey';
// 09:00 on 28 Nov in Adelaide (UTC+10:30 in summer), still 27 Nov in UTC.
const MORNING = new Date('2026-11-27T22:30:00Z');
const TODAY = '2026-11-28';
const SAVED: NotificationSettings = {
  ...DEFAULT_NOTIFICATION_SETTINGS,
  enabled: { ...DEFAULT_NOTIFICATION_SETTINGS.enabled, workout_reminder: false },
  promotionalOptIn: true,
};

const mockKeychain = new Map<string, string>();
const mockDayKeyWrites: string[] = [];
// Key operations (`get <key>`, `delete <key>`) a test holds, once each.
const mockHolds = new Map<string, Promise<void>>();
const mockHeld = async (op: string) => {
  const wait = mockHolds.get(op);
  mockHolds.delete(op);
  await wait;
};

jest.mock('react-native', () => ({ AppState: { addEventListener: jest.fn() } }));
jest.mock('expo-notifications', () => ({}));
jest.mock('expo-secure-store', () => ({
  getItemAsync: async (key: string) => {
    const value = mockKeychain.get(key) ?? null;
    await mockHeld(`get ${key}`);
    return value;
  },
  setItemAsync: async (key: string, value: string) => {
    if (key === 'lume.notificationDayKey') mockDayKeyWrites.push(value);
    mockKeychain.set(key, value);
  },
  deleteItemAsync: async (key: string) => {
    await mockHeld(`delete ${key}`);
    mockKeychain.delete(key);
  },
}));
jest.mock('./device', () => ({
  notificationPermission: jest.fn(),
  applySchedule: jest.fn(),
  clearReminders: jest.fn(async () => undefined),
}));
jest.mock('./pushToken', () => ({ removePushToken: jest.fn(async () => undefined) }));
jest.mock('@/lib/data/hooks', () => ({ fetchWeekLogs: jest.fn() }));

const schedule = jest.mocked(applySchedule);
const clear = jest.mocked(clearReminders);
const permission = jest.mocked(notificationPermission);
const weekLogs = jest.mocked(fetchWeekLogs);
const planned = (settings: NotificationSettings) => scheduleNotifications(MORNING, ZONE, settings, {});
const settle = () => jest.advanceTimersByTimeAsync(0);

function held() {
  let release: () => void = () => undefined;
  const wait = new Promise<void>((resolve) => (release = resolve));
  return { wait, release };
}

/** As the app does: the purge, then Clerk reports nobody signed in. */
async function signOut() {
  await resetAllStores();
  await setQueueAccount(null);
}

function expectNothingLeft() {
  expect(schedule).not.toHaveBeenCalled();
  expect(mockDayKeyWrites).toEqual([]);
  expect(mockKeychain.has(DAY_KEY)).toBe(false);
  expect(useSettingsStore.getState().notifications).toEqual(DEFAULT_NOTIFICATION_SETTINGS);
}

beforeEach(async () => {
  jest.useFakeTimers();
  jest.setSystemTime(MORNING);
  permission.mockReset().mockResolvedValue(true);
  schedule.mockReset().mockResolvedValue(undefined);
  clear.mockReset().mockResolvedValue(undefined);
  weekLogs.mockReset().mockResolvedValue([]);
  mockHolds.clear();
  mockKeychain.clear();
  await signOut();
  mockKeychain.clear();
  mockKeychain.set(SETTINGS_KEY, JSON.stringify(SAVED));
  mockDayKeyWrites.length = 0;
  await setQueueAccount('user_a');
});

afterEach(() => jest.useRealTimers());

/** Where a run waits, from its first read to just before it schedules. */
const POINTS: [string, (wait: Promise<void>) => void][] = [
  ['the settings read', (wait) => mockHolds.set(`get ${SETTINGS_KEY}`, wait)],
  ['the food log read', (wait) => weekLogs.mockReturnValueOnce(wait.then(() => []))],
  ['a food log read that fails', (wait) => weekLogs.mockReturnValueOnce(wait.then(() => Promise.reject(new Error('offline'))))],
  ['the day key read', (wait) => mockHolds.set(`get ${DAY_KEY}`, wait)],
  ['the permission read', (wait) => permission.mockReturnValueOnce(wait.then(() => true))],
];

describe.each(POINTS)('a sign-out during %s', (_label, hold) => {
  test('with no change pending schedules nothing and saves no day key', async () => {
    const { wait, release } = held();
    hold(wait);
    const run = runDailySchedule();
    await settle();
    await signOut();
    release();
    await run;
    expectNothingLeft();
  });

  test('with a change pending does the same', async () => {
    const { wait, release } = held();
    hold(wait);
    const run = runDailySchedule();
    await settle();
    useSettingsStore.getState().setNotifications({ promotionalOptIn: false });
    const changed = rescheduleToday();
    await settle();
    await signOut();
    release();
    await Promise.all([run, changed]);
    expectNothingLeft();
  });

  test('then another account signing in is scheduled its own', async () => {
    const { wait, release } = held();
    hold(wait);
    const run = runDailySchedule();
    await settle();
    await signOut();
    await setQueueAccount('user_b');
    release();
    await run;
    expect(schedule.mock.calls).toEqual([[planned(DEFAULT_NOTIFICATION_SETTINGS)]]);
    expect(mockKeychain.get(DAY_KEY)).toBe(TODAY);
  });
});

test('a sign-out while a change clears the day key does not bring the settings back', async () => {
  const clearing = held();
  mockHolds.set(`delete ${DAY_KEY}`, clearing.wait);
  const run = rescheduleToday();
  await settle();
  const purge = held();
  mockHolds.set(`delete ${SETTINGS_KEY}`, purge.wait); // still stored as the run goes on
  const signedOut = signOut();
  await settle();
  clearing.release();
  await run;
  purge.release();
  await signedOut;
  expectNothingLeft();
});

test('a sign-out while the reminders are being set saves no day key', async () => {
  const { wait, release } = held();
  schedule.mockReturnValueOnce(wait);
  const run = runDailySchedule();
  await settle();
  await signOut();
  release();
  await run;
  expect(schedule).toHaveBeenCalledTimes(1);
  expect(mockDayKeyWrites).toEqual([]);
});

test('a sign-out while the reminders are being set leaves none of them', async () => {
  const onDevice: string[] = [];
  const { wait, release } = held();
  schedule.mockImplementationOnce(async () => {
    onDevice.push('before the sign-out');
    await wait;
    onDevice.push('after the sign-out');
  });
  const run = runDailySchedule();
  await settle();
  clear.mockReset().mockImplementation(async () => void onDevice.splice(0));
  await signOut();
  expect(clear).toHaveBeenCalledTimes(1);
  expect(onDevice).toEqual([]);
  release();
  await run;
  expect(clear).toHaveBeenCalledTimes(2);
  expect(schedule).toHaveBeenCalledTimes(1);
  expect(onDevice).toEqual([]);
});

test('a sign-out with no run going schedules nothing and leaves no day key', async () => {
  await signOut();
  await settle();
  expectNothingLeft();
});

test('a launch run goes on for the account Clerk reports during it', async () => {
  await setQueueAccount(null);
  const { wait, release } = held();
  weekLogs.mockReturnValueOnce(wait.then(() => []));
  const run = runDailySchedule();
  await settle();
  await setQueueAccount('user_a');
  release();
  await run;
  expect(schedule.mock.calls).toEqual([[planned(SAVED)]]);
  expect(mockKeychain.get(DAY_KEY)).toBe(TODAY);
});

test('an account reported during the settings read asks for the food logs once, as that account', async () => {
  await setQueueAccount(null);
  const { wait, release } = held();
  mockHolds.set(`get ${SETTINGS_KEY}`, wait);
  const run = runDailySchedule();
  await settle();
  await setQueueAccount('user_a');
  release();
  await run;
  expect(weekLogs).toHaveBeenCalledTimes(1);
  expect(schedule.mock.calls).toEqual([[planned(SAVED)]]);
});

test('the same account all through is scheduled once, and the day key saved', async () => {
  await runDailySchedule();
  await runDailySchedule();
  expect(schedule.mock.calls).toEqual([[planned(SAVED)]]);
  expect(mockKeychain.get(DAY_KEY)).toBe(TODAY);
});
