// PHASE4_ROWS.md row 31, hunt round 1226: a property test on the saved promotional opt-in
// (src/lib/settings/store.ts), alongside the switch and quiet hours ones. Only a saved
// boolean true opts in; anything else, or no value at all, reads as off, and reading
// never writes the saved settings back. The Keychain is a map.
import { DEFAULT_NOTIFICATION_SETTINGS } from '@/lib/notifications/types';
import { hydrateNotificationSettings, useSettingsStore } from '@/lib/settings/store';
import { pickFrom, type Pick } from './helpers/seededPick';

const mockKeychain = new Map<string, string>();
const mockWrite = jest.fn();
jest.mock('expo-secure-store', () => ({
  getItemAsync: async (key: string) => mockKeychain.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => mockWrite(key, value),
  deleteItemAsync: async (key: string) => void mockKeychain.delete(key),
}));

const KEY = 'lume.notificationSettings';
const RUNS = 300;
const SEEDS = [1, 1226, 20261204];
/** NaN is saved as null and an undefined key is left out, as JSON.stringify does. */
const SAVED = [true, false, 'true', 'TRUE', 1, 0, null, undefined, '', 'yes', NaN, {}, []];
const LETTERS = 'abcdefghijklmnopqrstuvwxyzTRUE '.split('');

function anyString(pick: Pick): string {
  const length = pick([1, 2, 3, 4, 5, 6, 7, 8]);
  return Array.from({ length }, () => pick(LETTERS)).join('');
}

/** The saved settings as stored, every field but the opt-in left at its default. */
function storedWith(optIn: unknown): string {
  const { promotionalOptIn: _left, ...rest } = DEFAULT_NOTIFICATION_SETTINGS;
  return JSON.stringify({ ...rest, promotionalOptIn: optIn });
}

/** Shown as opted in first, so a reader that kept what was shown would be caught. */
async function readOptIn(raw: string): Promise<boolean> {
  useSettingsStore.setState({ notifications: { ...DEFAULT_NOTIFICATION_SETTINGS, promotionalOptIn: true } });
  mockKeychain.set(KEY, raw);
  mockWrite.mockClear();
  await hydrateNotificationSettings();
  return useSettingsStore.getState().notifications.promotionalOptIn;
}

test.each(SEEDS)('seed %i: only a saved true opts in, and reading writes nothing back', async (seed) => {
  const pick = pickFrom(seed);
  for (let i = 0; i < RUNS; i++) {
    const saved = pick([false, false, false, true]) ? anyString(pick) : pick(SAVED);
    const raw = storedWith(saved);
    expect({ saved, optedIn: await readOptIn(raw) }).toEqual({ saved, optedIn: saved === true });
    expect(mockWrite).not.toHaveBeenCalled();
    expect(mockKeychain.get(KEY)).toBe(raw);
  }
});

test('with no opt-in saved at all, it reads as off', async () => {
  const { promotionalOptIn: _left, ...rest } = DEFAULT_NOTIFICATION_SETTINGS;
  expect(await readOptIn(JSON.stringify(rest))).toBe(false);
  expect(mockWrite).not.toHaveBeenCalled();
});
