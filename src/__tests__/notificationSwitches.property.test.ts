// PHASE4_ROWS.md row 31, hunt round 1223: property tests on the saved notification
// switches (src/lib/settings/store.ts), alongside the quiet hours ones in
// quietHours.property.test.ts. Each switch reads as saved only when it is a boolean, and
// as its default otherwise; the oracle builds that answer key by key, so it shares no
// code with the app. The Keychain is a map.
import { DEFAULT_NOTIFICATION_SETTINGS, type NotificationSettings } from '@/lib/notifications/types';
import { hydrateNotificationSettings, useSettingsStore } from '@/lib/settings/store';
import { pickFrom, type Pick } from './helpers/seededPick';

const mockKeychain = new Map<string, string>();
jest.mock('expo-secure-store', () => ({
  getItemAsync: async (key: string) => mockKeychain.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => void mockKeychain.set(key, value),
  deleteItemAsync: async (key: string) => void mockKeychain.delete(key),
}));

type Switches = NotificationSettings['enabled'];

const KEY = 'lume.notificationSettings';
const RUNS = 300;
const SEEDS = [1, 1223, 20261204];
const DEFAULTS: Switches = DEFAULT_NOTIFICATION_SETTINGS.enabled;
const SWITCHES = Object.keys(DEFAULTS) as (keyof Switches)[];
/** Each switch the opposite of its default, so a reader that kept the shown ones would be caught. */
const SHOWN = Object.fromEntries(SWITCHES.map((s) => [s, !DEFAULTS[s]])) as Switches;
const NOT_A_SWITCH = ['no', 'true', '', 0, 1, -1, 0.5, null, [], [true], {}, { on: true }];
const NOT_SWITCHES = ['no', 1, null, true, [], [true, false]];

/** Some switches saved as booleans, some malformed, some left out; now and then not an object at all. */
function anySaved(pick: Pick): unknown {
  if (pick([false, false, false, true])) return pick(NOT_SWITCHES);
  const saved: Record<string, unknown> = {};
  for (const s of SWITCHES) {
    const kind = pick(['saved', 'malformed', 'missing'] as const);
    if (kind === 'saved') saved[s] = pick([true, false]);
    else if (kind === 'malformed') saved[s] = pick(NOT_A_SWITCH);
  }
  return saved;
}

/** A saved boolean as saved, anything else as the default. */
function expected(saved: unknown): Switches {
  const fields = typeof saved === 'object' && saved !== null && !Array.isArray(saved) ? (saved as Record<string, unknown>) : {};
  return Object.fromEntries(SWITCHES.map((s) => [s, typeof fields[s] === 'boolean' ? fields[s] : DEFAULTS[s]])) as Switches;
}

async function readSaved(enabled: unknown): Promise<Switches> {
  useSettingsStore.setState({ notifications: { ...DEFAULT_NOTIFICATION_SETTINGS, enabled: SHOWN } });
  mockKeychain.set(KEY, JSON.stringify({ ...DEFAULT_NOTIFICATION_SETTINGS, enabled }));
  await hydrateNotificationSettings();
  return useSettingsStore.getState().notifications.enabled;
}

test.each(SEEDS)('seed %i: every switch reads as a boolean, saved when it is one and the default otherwise', async (seed) => {
  const pick = pickFrom(seed);
  for (let i = 0; i < RUNS; i++) {
    const saved = anySaved(pick);
    expect({ saved, read: await readSaved(saved) }).toEqual({ saved, read: expected(saved) });
  }
});

test('a saved boolean is read as saved, and a missing switch keeps its default', async () => {
  expect(await readSaved({ meal_reminder: false })).toEqual({ ...DEFAULTS, meal_reminder: false });
});
