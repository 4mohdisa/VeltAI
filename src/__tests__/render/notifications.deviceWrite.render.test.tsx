// PHASE4_ROWS.md row 31: a notification switch or quiet hours change on Profile
// (src/components/domain/NotificationSettingsList.tsx) that the device does not store
// says so, and the row shows the saved value again. device.ts is mocked; storage is an
// in-memory map whose write can be refused.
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
const mockWrite = { isRefused: false };
jest.mock('@/lib/storage/secureStore', () => ({
  ...jest.requireActual('@/lib/storage/secureStore'),
  getItem: async (key: string) => mockStored.get(key) ?? null,
  readItem: async (key: string) => mockStored.get(key) ?? null,
  setItem: async (key: string, value: string) => {
    if (mockWrite.isRefused) return false;
    mockStored.set(key, value);
    return true;
  },
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const LABEL = en.notifications.workout_reminder.label;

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
const workoutSwitch = (tree: Tree) => findAll(tree, (p) => p.accessibilityRole === 'switch' && p.accessibilityLabel === LABEL)[0];

async function turnWorkoutOff(tree: Tree) {
  await act(async () => {
    (workoutSwitch(tree).props.onValueChange as (on: boolean) => void)(false);
  });
  await settle();
  await settle();
}

beforeEach(() => {
  mockStored.clear();
  mockStored.set(STORAGE_KEYS.notificationSettings, JSON.stringify(DEFAULT_NOTIFICATION_SETTINGS));
  mockWrite.isRefused = false;
  useSettingsStore.getState().reset();
  useToastStore.getState().dismiss();
});

afterEach(() => unmountAll());

test('a switch the device does not store goes back to its saved value and says so', async () => {
  const tree = await render();
  expect(workoutSwitch(tree).props.value).toBe(true);
  mockWrite.isRefused = true;

  await turnWorkoutOff(tree);

  expect(workoutSwitch(tree).props.value).toBe(true);
  expect(useSettingsStore.getState().notifications.enabled.workout_reminder).toBe(true);
  expect(useToastStore.getState().current).toMatchObject({ message: en.preferences.food.saveFailed, tone: 'error' });

  // The next change that lands stores what the screen shows, not the refused one.
  mockWrite.isRefused = false;
  await act(async () => (workoutSwitch(tree).props.onValueChange as (on: boolean) => void)(true));
  await settle();
  expect(JSON.parse(mockStored.get(STORAGE_KEYS.notificationSettings) ?? '{}').enabled.workout_reminder).toBe(true);
});

test('a switch the device stores stays as set, with no error', async () => {
  const tree = await render();
  await turnWorkoutOff(tree);
  expect(workoutSwitch(tree).props.value).toBe(false);
  expect(JSON.parse(mockStored.get(STORAGE_KEYS.notificationSettings) ?? '{}').enabled.workout_reminder).toBe(false);
  expect(useToastStore.getState().current).toBeNull();
});
