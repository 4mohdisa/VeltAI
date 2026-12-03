// Row 10b part 2: the Notifications group on Settings
// (src/components/domain/NotificationSettingsList.tsx, mounted in
// src/app/profile/index.tsx). Each switch shows its saved value, a toggle is
// saved on the device, promotional starts off, and quiet hours show the saved
// times. Storage is an in-memory map.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import { NotificationSettingsList } from '@/components/domain/NotificationSettingsList';
import en from '@/lib/i18n/locales/en.json';
import { DEFAULT_NOTIFICATION_SETTINGS, type NotificationSettings } from '@/lib/notifications/types';
import { useSettingsStore } from '@/lib/settings/store';
import { act, findAll, renderScreen } from './helpers';

const mockStored = new Map<string, string>();
let mockLocked = false;
jest.mock('@/lib/storage/secureStore', () => ({
  ...jest.requireActual('@/lib/storage/secureStore'),
  readItem: async (key: string) => {
    if (mockLocked) throw new Error('keychain locked');
    return mockStored.get(key) ?? null;
  },
  setItem: async (key: string, value: string) => {
    mockStored.set(key, value);
    return true;
  },
}));

const KEY = 'lume.notificationSettings';
const N = en.notifications;
const CATEGORIES = ['meal_reminder', 'workout_reminder', 'streak_at_risk', 'weekly_summary'] as const;
const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

async function render() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <NotificationSettingsList />
    </SafeAreaProvider>,
  );
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
  return tree;
}

type Tree = Awaited<ReturnType<typeof render>>;

const switchFor = (tree: Tree, label: string) =>
  findAll(tree, (p) => p.accessibilityRole === 'switch' && p.accessibilityLabel === label)[0];
const isOn = (tree: Tree, label: string) => switchFor(tree, label).props.value as boolean;
const saved = () => JSON.parse(mockStored.get(KEY) ?? 'null') as NotificationSettings | null;

beforeEach(() => {
  mockStored.clear();
  mockLocked = false;
  useSettingsStore.getState().reset();
});

test('there is one switch per category, under the Notifications title', async () => {
  const tree = await render();
  expect(JSON.stringify(tree.toJSON())).toContain(en.settings.notifications);
  for (const c of [...CATEGORIES, 'promotional'] as const) expect(switchFor(tree, N[c].label)).toBeDefined();
});

test('promotional is off by default and the other categories are on', async () => {
  const tree = await render();
  expect(isOn(tree, N.promotional.label)).toBe(false);
  for (const c of CATEGORIES) expect(isOn(tree, N[c].label)).toBe(true);
});

test('each switch reads its saved value', async () => {
  mockStored.set(
    KEY,
    JSON.stringify({
      enabled: { meal_reminder: false, workout_reminder: true, streak_at_risk: false, weekly_summary: true },
      quietHours: DEFAULT_NOTIFICATION_SETTINGS.quietHours,
      promotionalOptIn: true,
    }),
  );
  const tree = await render();
  expect(isOn(tree, N.meal_reminder.label)).toBe(false);
  expect(isOn(tree, N.workout_reminder.label)).toBe(true);
  expect(isOn(tree, N.streak_at_risk.label)).toBe(false);
  expect(isOn(tree, N.weekly_summary.label)).toBe(true);
  expect(isOn(tree, N.promotional.label)).toBe(true);
});

test.each(CATEGORIES)('turning %s off is saved and leaves the others alone', async (category) => {
  const tree = await render();
  await act(async () => {
    switchFor(tree, N[category].label).props.onValueChange(false);
  });
  expect(isOn(tree, N[category].label)).toBe(false);
  expect(saved()?.enabled).toEqual({ ...DEFAULT_NOTIFICATION_SETTINGS.enabled, [category]: false });
  expect(saved()?.promotionalOptIn).toBe(false);
});

test('opting in to promotional is saved as its own choice', async () => {
  const tree = await render();
  await act(async () => {
    switchFor(tree, N.promotional.label).props.onValueChange(true);
  });
  expect(isOn(tree, N.promotional.label)).toBe(true);
  expect(saved()).toEqual({ ...DEFAULT_NOTIFICATION_SETTINGS, promotionalOptIn: true });
});

test('a saved promotional value that is not true reads as off', async () => {
  mockStored.set(KEY, JSON.stringify({ promotionalOptIn: 'yes' }));
  const tree = await render();
  expect(isOn(tree, N.promotional.label)).toBe(false);
});

test('quiet hours show the default and the saved times', async () => {
  const value = (start: string, end: string) => N.quietHours.value.replace('{{start}}', start).replace('{{end}}', end);
  expect(JSON.stringify((await render()).toJSON())).toContain(value('22:00', '07:00'));

  mockStored.set(KEY, JSON.stringify({ ...DEFAULT_NOTIFICATION_SETTINGS, quietHours: { start: 21 * 60 + 30, end: 6 * 60 } }));
  const text = JSON.stringify((await render()).toJSON());
  expect(text).toContain(N.quietHours.label);
  expect(text).toContain(value('21:30', '06:00'));
});

describe('when the saved settings cannot be read', () => {
  const SAVED: NotificationSettings = {
    enabled: { meal_reminder: false, workout_reminder: true, streak_at_risk: false, weekly_summary: true },
    quietHours: { start: 21 * 60, end: 6 * 60 },
    promotionalOptIn: true,
  };
  const step = async (tree: Tree, edge: 'start' | 'end', actionName: 'increment' | 'decrement') => {
    const stepper = findAll(tree, (p) => p.testID === `quiet-hours-${edge}` && p.accessibilityRole === 'adjustable')[0];
    await act(async () => {
      stepper.props.onAccessibilityAction({ nativeEvent: { actionName } });
      await new Promise((r) => setImmediate(r));
    });
  };

  beforeEach(() => {
    mockStored.set(KEY, JSON.stringify(SAVED));
  });

  test('the switches keep the last known values', async () => {
    await render();
    mockLocked = true;
    const tree = await render();
    for (const c of CATEGORIES) expect(isOn(tree, N[c].label)).toBe(SAVED.enabled[c]);
    expect(isOn(tree, N.promotional.label)).toBe(true);
    expect(saved()).toEqual(SAVED);
  });

  test('a switch turned after that brings the saved values back on screen', async () => {
    mockLocked = true;
    const tree = await render();
    mockLocked = false;
    await act(async () => {
      switchFor(tree, N.workout_reminder.label).props.onValueChange(false);
      await new Promise((r) => setImmediate(r));
    });
    expect(saved()).toEqual({ ...SAVED, enabled: { ...SAVED.enabled, workout_reminder: false } });
    expect(isOn(tree, N.meal_reminder.label)).toBe(false);
    expect(isOn(tree, N.promotional.label)).toBe(true);
  });

  test('two changes of the quiet hours start leave the saved end alone', async () => {
    mockLocked = true;
    const tree = await render();
    const row = findAll(tree, (p) => p.accessibilityRole === 'button' && String(p.accessibilityLabel).startsWith(N.quietHours.label))[0];
    await act(async () => {
      row.props.onPress();
    });
    mockLocked = false;
    await step(tree, 'start', 'decrement');
    await step(tree, 'start', 'decrement');
    expect(saved()).toEqual({ ...SAVED, quietHours: { start: 21 * 60 + 30, end: 6 * 60 } });
  });
});

test('with no saved quiet hours the row opens the default window and a change saves a full one', async () => {
  mockStored.set(KEY, JSON.stringify({ ...DEFAULT_NOTIFICATION_SETTINGS, quietHours: null }));
  const tree = await render();
  const row = findAll(tree, (p) => p.accessibilityRole === 'button' && String(p.accessibilityLabel).startsWith(N.quietHours.label))[0];
  expect(row).toBeDefined();
  expect(JSON.stringify(tree.toJSON())).not.toContain(N.quietHours.value.replace('{{start}}', '22:00').replace('{{end}}', '07:00'));

  await act(async () => {
    row.props.onPress();
  });
  const stepper = (edge: 'start' | 'end') =>
    findAll(tree, (p) => p.testID === `quiet-hours-${edge}` && p.accessibilityRole === 'adjustable')[0];
  expect(stepper('start').props.accessibilityValue).toEqual({ text: '22:00' });
  expect(stepper('end').props.accessibilityValue).toEqual({ text: '07:00' });

  await act(async () => {
    stepper('start').props.onAccessibilityAction({ nativeEvent: { actionName: 'increment' } });
    await new Promise((r) => setImmediate(r));
  });
  expect(saved()?.quietHours).toEqual({ start: 22 * 60 + 15, end: 7 * 60 });
});
