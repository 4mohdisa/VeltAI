// PHASE4_ROWS.md row 31: a failed Keychain read of the notification settings is not
// taken for nothing saved (src/lib/settings/store.ts). Every test starts as a fresh
// launch, with the store at its defaults; the Keychain is a map.
import { DEFAULT_NOTIFICATION_SETTINGS, type NotificationSettings } from '@/lib/notifications/types';

const KEY = 'lume.notificationSettings';
const SAVED: NotificationSettings = {
  enabled: { meal_reminder: false, workout_reminder: true, streak_at_risk: false, weekly_summary: true },
  quietHours: { start: 21 * 60, end: 6 * 60 },
  promotionalOptIn: true,
};

const mockKeychain = new Map<string, string>();
const mockRead = jest.fn();
const mockWrite = jest.fn();
jest.mock('expo-secure-store', () => ({
  getItemAsync: (key: string) => mockRead(key),
  setItemAsync: (key: string, value: string) => mockWrite(key, value),
  deleteItemAsync: async (key: string) => void mockKeychain.delete(key),
}));

let store: typeof import('@/lib/settings/store');

const stored = () => JSON.parse(mockKeychain.get(KEY) ?? 'null');
const shown = () => store.useSettingsStore.getState().notifications;
const settle = () => new Promise((r) => setImmediate(r));
const lockReads = () => mockRead.mockRejectedValue(new Error('keychain locked'));
const unlockReads = () => mockRead.mockImplementation(async (key: string) => mockKeychain.get(key) ?? null);

async function save(patch: Partial<NotificationSettings>) {
  store.useSettingsStore.getState().setNotifications(patch);
  await settle();
}
const turn = (category: keyof NotificationSettings['enabled'], on: boolean) =>
  save({ enabled: { ...shown().enabled, [category]: on } });

beforeEach(() => {
  mockKeychain.clear();
  mockKeychain.set(KEY, JSON.stringify(SAVED));
  mockWrite.mockReset().mockImplementation(async (key: string, value: string) => void mockKeychain.set(key, value));
  mockRead.mockReset();
  unlockReads();
  jest.isolateModules(() => {
    store = jest.requireActual('@/lib/settings/store');
  });
});

describe('reads that succeed', () => {
  test('the saved settings are shown and a change saves at once over them, with no second read', async () => {
    await store.hydrateNotificationSettings();
    expect(shown()).toEqual(SAVED);
    store.useSettingsStore.getState().setNotifications({ promotionalOptIn: false });
    expect(mockWrite).toHaveBeenCalledTimes(1);
    await settle();
    expect(stored()).toEqual({ ...SAVED, promotionalOptIn: false });
    expect(mockRead).toHaveBeenCalledTimes(1);
  });

  test.each([
    ['nothing saved', null],
    ['invalid JSON', '{not json'],
  ])('%s keeps the defaults, and the next change saves', async (_label, raw) => {
    mockKeychain.clear();
    if (raw !== null) mockKeychain.set(KEY, raw);
    await store.hydrateNotificationSettings();
    expect(shown()).toEqual(DEFAULT_NOTIFICATION_SETTINGS);
    await save({ promotionalOptIn: true });
    expect(stored()).toEqual({ ...DEFAULT_NOTIFICATION_SETTINGS, promotionalOptIn: true });
  });
});

describe('a read that fails', () => {
  test('writes nothing, and keeps the last known settings on screen', async () => {
    await store.hydrateNotificationSettings();
    lockReads();
    await store.hydrateNotificationSettings();
    expect(shown()).toEqual(SAVED);
    expect(stored()).toEqual(SAVED);
    expect(mockWrite).not.toHaveBeenCalled();
  });

  test('once, then a retry shows the saved settings', async () => {
    mockRead.mockRejectedValueOnce(new Error('keychain locked'));
    await store.hydrateNotificationSettings();
    expect(shown()).toEqual(DEFAULT_NOTIFICATION_SETTINGS);
    await store.hydrateNotificationSettings();
    expect(shown()).toEqual(SAVED);
    expect(mockWrite).not.toHaveBeenCalled();
  });

  test('a save then reads again, and changes only the switch that was touched', async () => {
    mockRead.mockRejectedValueOnce(new Error('keychain locked'));
    await store.hydrateNotificationSettings();
    await turn('workout_reminder', false);
    const want = { ...SAVED, enabled: { ...SAVED.enabled, workout_reminder: false } };
    expect(stored()).toEqual(want);
    expect(shown()).toEqual(want);
  });

  test('a save then changes only the quiet hours time that was touched', async () => {
    mockRead.mockRejectedValueOnce(new Error('keychain locked'));
    await store.hydrateNotificationSettings();
    await save({ quietHours: { start: 21 * 60 + 45, end: 7 * 60 } });
    expect(stored()).toEqual({ ...SAVED, quietHours: { start: 21 * 60 + 45, end: 6 * 60 } });
  });

  test('a time that meets the saved other one keeps the saved quiet hours', async () => {
    mockRead.mockRejectedValueOnce(new Error('keychain locked'));
    await store.hydrateNotificationSettings();
    await save({ quietHours: { start: 6 * 60, end: 7 * 60 } });
    expect(stored()).toEqual(SAVED);
    expect(shown()).toEqual(SAVED);
  });

  test('again at the save writes nothing; every change is kept and saved by the next good read', async () => {
    lockReads();
    await store.hydrateNotificationSettings();
    await turn('workout_reminder', false);
    await save({ promotionalOptIn: true });
    await save({ promotionalOptIn: false }); // the default, but chosen
    await turn('streak_at_risk', false);
    await turn('streak_at_risk', true);
    expect(mockWrite).not.toHaveBeenCalled();
    expect(shown().enabled.workout_reminder).toBe(false);
    unlockReads();
    await store.hydrateNotificationSettings();
    const want = {
      ...SAVED,
      enabled: { ...SAVED.enabled, workout_reminder: false, streak_at_risk: true },
      promotionalOptIn: false,
    };
    expect(stored()).toEqual(want);
    expect(shown()).toEqual(want);
  });
});

test('a save before any read reads first', async () => {
  await turn('workout_reminder', false);
  expect(stored()).toEqual({ ...SAVED, enabled: { ...SAVED.enabled, workout_reminder: false } });
});

test('a save during a later read waits for it, so the older answer does not undo it', async () => {
  await store.hydrateNotificationSettings();
  let answer: (raw: string) => void = () => undefined;
  mockRead.mockReturnValueOnce(new Promise<string>((resolve) => (answer = resolve)));
  void store.hydrateNotificationSettings();
  await save({ promotionalOptIn: false });
  answer(JSON.stringify(SAVED));
  await settle();
  expect(shown().promotionalOptIn).toBe(false);
  expect(stored()).toEqual({ ...SAVED, promotionalOptIn: false });
});

test('a write that fails is tried again after the next read', async () => {
  await store.hydrateNotificationSettings();
  mockWrite.mockRejectedValueOnce(new Error('keychain locked'));
  await save({ promotionalOptIn: false });
  expect(stored()).toEqual(SAVED);
  await store.hydrateNotificationSettings();
  expect(shown().promotionalOptIn).toBe(false);
  expect(stored()).toEqual({ ...SAVED, promotionalOptIn: false });
});

test('signing out during a read drops the change and what was read', async () => {
  let answer: (raw: string) => void = () => undefined;
  mockRead.mockReturnValueOnce(new Promise<string>((resolve) => (answer = resolve)));
  void store.hydrateNotificationSettings();
  await turn('workout_reminder', false);
  store.useSettingsStore.getState().reset();
  answer(JSON.stringify(SAVED));
  await settle();
  expect(shown()).toEqual(DEFAULT_NOTIFICATION_SETTINGS);
  expect(mockWrite).not.toHaveBeenCalled();
});
