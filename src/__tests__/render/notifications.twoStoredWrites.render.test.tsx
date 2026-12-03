// PHASE4_ROWS.md row 31: two notification changes on Profile
// (src/components/domain/NotificationSettingsList.tsx) whose device writes overlap both
// stay once both writes land. The first write used to count as refused because the
// second change was still unsaved, so the screen undid both and showed the error.
// device.ts is mocked; storage is an in-memory map whose writes are held until the test
// lets them land.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import { NotificationSettingsList } from '@/components/domain/NotificationSettingsList';
import { useToastStore } from '@/components/display/toastStore';
import en from '@/lib/i18n/locales/en.json';
import { DEFAULT_NOTIFICATION_SETTINGS } from '@/lib/notifications/types';
import { useSettingsStore } from '@/lib/settings/store';
import { STORAGE_KEYS } from '@/lib/storage/secureStore';
import { act, findAll, renderScreen, unmountAll } from './helpers';

jest.mock('@/lib/notifications/device', () => ({
  notificationPermission: jest.fn(async () => false),
  applySchedule: jest.fn(async () => undefined),
  clearReminders: jest.fn(async () => undefined),
}));
jest.mock('@/lib/data/hooks', () => ({ fetchWeekLogs: async () => [] }));

const mockStored = new Map<string, string>();
const mockWrite = { isHeld: false, held: [] as (() => void)[] };
jest.mock('@/lib/storage/secureStore', () => ({
  ...jest.requireActual('@/lib/storage/secureStore'),
  getItem: async (key: string) => mockStored.get(key) ?? null,
  readItem: async (key: string) => mockStored.get(key) ?? null,
  setItem: async (key: string, value: string) => {
    if (!mockWrite.isHeld) {
      mockStored.set(key, value);
      return true;
    }
    return new Promise<boolean>((resolve) =>
      mockWrite.held.push(() => {
        mockStored.set(key, value);
        resolve(true);
      }),
    );
  },
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const MEAL = en.notifications.meal_reminder.label;
const WORKOUT = en.notifications.workout_reminder.label;

const settle = () =>
  act(async () => {
    await new Promise((r) => setImmediate(r));
  });

async function render() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <NotificationSettingsList />
    </SafeAreaProvider>,
  );
  await settle();
  return tree;
}

type Tree = Awaited<ReturnType<typeof render>>;
const switchFor = (tree: Tree, label: string) =>
  findAll(tree, (p) => p.accessibilityRole === 'switch' && p.accessibilityLabel === label)[0];

const turnOff = (tree: Tree, label: string) =>
  act(async () => (switchFor(tree, label).props.onValueChange as (on: boolean) => void)(false));

async function landHeldWrites() {
  while (mockWrite.held.length > 0) {
    await act(async () => mockWrite.held.shift()?.());
    await settle();
  }
}

beforeEach(() => {
  mockStored.clear();
  mockStored.set(STORAGE_KEYS.notificationSettings, JSON.stringify(DEFAULT_NOTIFICATION_SETTINGS));
  mockWrite.isHeld = false;
  mockWrite.held = [];
  useSettingsStore.getState().reset();
  useToastStore.getState().dismiss();
});

afterEach(() => unmountAll());

test('two switches whose writes overlap stay off once both writes land', async () => {
  const tree = await render();
  mockWrite.isHeld = true;

  await turnOff(tree, MEAL);
  await turnOff(tree, WORKOUT);
  await settle();
  await landHeldWrites();

  expect(switchFor(tree, MEAL).props.value).toBe(false);
  expect(switchFor(tree, WORKOUT).props.value).toBe(false);
  expect(JSON.parse(mockStored.get(STORAGE_KEYS.notificationSettings) ?? 'null').enabled).toMatchObject({
    meal_reminder: false,
    workout_reminder: false,
  });
  expect(useToastStore.getState().current).toBeNull();
});
