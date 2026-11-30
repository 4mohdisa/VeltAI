/**
 * @jest-environment ./src/__tests__/mocks/timeZoneEnvironment.js
 * @jest-environment-options {"timeZone": "Australia/Adelaide"}
 */
// PHASE4_ROWS.md row 31, item 4: a settings change made while a daily run is going is in
// that day's reminders, and the day key is saved only once they match. Fake clock in
// Adelaide, mocked AppState, device.ts and food log read; the Keychain is a map.
import { useSettingsStore } from '@/lib/settings/store';
import { rescheduleToday, runDailySchedule } from './daily';
import { applySchedule, notificationPermission } from './device';
import { scheduleNotifications } from './schedule';
import { DEFAULT_NOTIFICATION_SETTINGS, type NotificationSettings } from './types';

const ZONE = 'Australia/Adelaide';
const SETTINGS_KEY = 'lume.notificationSettings';
const DAY_KEY = 'lume.notificationDayKey';
// 09:00 on 28 Nov in Adelaide (UTC+10:30 in summer), still 27 Nov in UTC.
const MORNING = new Date('2026-11-27T22:30:00Z');
const TODAY = '2026-11-28';
const YESTERDAY = '2026-11-27';
const { enabled } = DEFAULT_NOTIFICATION_SETTINGS;
const WORKOUT_OFF: NotificationSettings = {
  ...DEFAULT_NOTIFICATION_SETTINGS,
  enabled: { ...enabled, workout_reminder: false },
};

const mockKeychain = new Map<string, string>();
const mockDayKeyWrites: string[] = [];
// Set by a test to hold the day key write.
let mockHoldDayKey: Promise<void> | null = null;
let mockLocked = false;

jest.mock('react-native', () => ({ AppState: { addEventListener: jest.fn() } }));
jest.mock('expo-secure-store', () => ({
  getItemAsync: async (key: string) => {
    if (mockLocked) throw new Error('keychain locked');
    return mockKeychain.get(key) ?? null;
  },
  setItemAsync: async (key: string, value: string) => {
    if (key === 'lume.notificationDayKey') {
      mockDayKeyWrites.push(value);
      await mockHoldDayKey;
    }
    mockKeychain.set(key, value);
  },
  deleteItemAsync: async (key: string) => void mockKeychain.delete(key),
}));
jest.mock('./device', () => ({ notificationPermission: jest.fn(), applySchedule: jest.fn() }));
jest.mock('@/lib/data/hooks', () => ({ fetchWeekLogs: jest.fn(async () => []) }));

const schedule = jest.mocked(applySchedule);
const permission = jest.mocked(notificationPermission);
const planned = (settings: NotificationSettings) => scheduleNotifications(MORNING, ZONE, settings, {});
const lastPlan = () => schedule.mock.calls.at(-1)?.[0];
const settle = () => jest.advanceTimersByTimeAsync(0);

function held() {
  let release: () => void = () => undefined;
  const wait = new Promise<void>((resolve) => (release = resolve));
  return { wait, release };
}

/** What a switch on the Settings screen does. */
function change(patch: Partial<NotificationSettings>): Promise<void> {
  useSettingsStore.getState().setNotifications(patch);
  return rescheduleToday();
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(MORNING);
  permission.mockReset().mockResolvedValue(true);
  schedule.mockReset().mockResolvedValue(undefined);
  useSettingsStore.getState().reset();
  mockKeychain.clear();
  mockDayKeyWrites.length = 0;
  mockHoldDayKey = null;
  mockLocked = false;
});

afterEach(() => jest.useRealTimers());

test('a change while the reminders are being set is in them before the day key is saved', async () => {
  const { wait, release } = held();
  schedule.mockReturnValueOnce(wait);
  const run = runDailySchedule();
  await settle();
  expect(schedule.mock.calls).toEqual([[planned(DEFAULT_NOTIFICATION_SETTINGS)]]);
  const changed = change({ enabled: WORKOUT_OFF.enabled });
  await settle();
  // The key may be written only after the second schedule.
  schedule.mockImplementationOnce(async () => expect(mockDayKeyWrites).toEqual([]));
  release();
  await Promise.all([run, changed]);
  expect(schedule).toHaveBeenCalledTimes(2);
  expect(lastPlan()).toEqual(planned(WORKOUT_OFF));
  expect(mockDayKeyWrites).toEqual([TODAY]);
  expect(mockKeychain.get(DAY_KEY)).toBe(TODAY);
});

test('a change while the day key is being saved schedules again', async () => {
  const { wait, release } = held();
  mockHoldDayKey = wait;
  const run = runDailySchedule();
  await settle();
  expect(mockDayKeyWrites).toEqual([TODAY]);
  const changed = change({ enabled: WORKOUT_OFF.enabled });
  await settle();
  release();
  await Promise.all([run, changed]);
  expect(schedule).toHaveBeenCalledTimes(2);
  expect(lastPlan()).toEqual(planned(WORKOUT_OFF));
  expect(mockKeychain.get(DAY_KEY)).toBe(TODAY);
});

test('several changes during one run end with one more run on the last of them', async () => {
  const { wait, release } = held();
  schedule.mockReturnValueOnce(wait);
  const run = runDailySchedule();
  await settle();
  const changes = [
    change({ enabled: { ...enabled, meal_reminder: false } }),
    change({ promotionalOptIn: true }),
    change({ quietHours: { start: 20 * 60, end: 6 * 60 } }),
  ];
  await settle();
  release();
  await Promise.all([run, ...changes]);
  expect(schedule).toHaveBeenCalledTimes(2);
  expect(lastPlan()).toEqual(
    planned({ enabled: { ...enabled, meal_reminder: false }, promotionalOptIn: true, quietHours: { start: 20 * 60, end: 6 * 60 } }),
  );
});

test('permission granted during a run that found none schedules today', async () => {
  const { wait, release } = held();
  permission.mockReturnValueOnce(wait.then(() => false));
  const run = runDailySchedule();
  await settle();
  const granted = rescheduleToday();
  await settle();
  release();
  await Promise.all([run, granted]);
  expect(schedule.mock.calls).toEqual([[planned(DEFAULT_NOTIFICATION_SETTINGS)]]);
});

test('a change during a run that then fails is still scheduled', async () => {
  const { wait, release } = held();
  schedule.mockReturnValueOnce(wait.then(() => Promise.reject(new Error('no slot'))));
  const run = runDailySchedule();
  await settle();
  const changed = change({ enabled: WORKOUT_OFF.enabled });
  await settle();
  release();
  await Promise.all([run, changed]);
  expect(lastPlan()).toEqual(planned(WORKOUT_OFF));
  expect(mockDayKeyWrites).toEqual([TODAY]);
});

test.each(['cannot be scheduled', 'cannot be read back'])(
  'a change that %s leaves no day key, so the next run tries again',
  async (how) => {
    mockKeychain.set(DAY_KEY, YESTERDAY);
    const { wait, release } = held();
    schedule.mockReturnValueOnce(wait);
    const run = runDailySchedule();
    await settle();
    const changed = change({ enabled: WORKOUT_OFF.enabled });
    await settle();
    if (how === 'cannot be scheduled') schedule.mockRejectedValueOnce(new Error('no slot'));
    else mockLocked = true;
    release();
    await Promise.all([run, changed]);
    expect(mockKeychain.has(DAY_KEY)).toBe(false);
    mockLocked = false;
    await runDailySchedule();
    expect(lastPlan()).toEqual(planned(WORKOUT_OFF));
    expect(mockKeychain.get(DAY_KEY)).toBe(TODAY);
  },
);

test('with no change, overlapping runs schedule once', async () => {
  mockKeychain.set(SETTINGS_KEY, JSON.stringify(WORKOUT_OFF));
  await Promise.all([runDailySchedule(), runDailySchedule()]);
  await runDailySchedule();
  expect(schedule.mock.calls).toEqual([[planned(WORKOUT_OFF)]]);
  expect(mockKeychain.get(DAY_KEY)).toBe(TODAY);
});

test('a change with no run going schedules once', async () => {
  await runDailySchedule();
  await change({ enabled: WORKOUT_OFF.enabled });
  expect(schedule.mock.calls).toEqual([[planned(DEFAULT_NOTIFICATION_SETTINGS)], [planned(WORKOUT_OFF)]]);
  expect(mockKeychain.get(DAY_KEY)).toBe(TODAY);
});
