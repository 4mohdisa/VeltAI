// PHASE4_ROWS.md row 31: notification changes on Profile
// (src/components/domain/NotificationSettingsList.tsx) that the device refuses show
// one error toast per refused save, never two for one, in the notifications
// wording, not the food one. Same harness as
// notifications.twoRefusedWrites.render.test.tsx.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import * as toastStore from '@/components/display/toastStore';
import { NotificationSettingsList } from '@/components/domain/NotificationSettingsList';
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
const mockWrite = { isRefused: false, held: [] as (() => void)[] };
jest.mock('@/lib/storage/secureStore', () => ({
  ...jest.requireActual('@/lib/storage/secureStore'),
  getItem: async (key: string) => mockStored.get(key) ?? null,
  readItem: async (key: string) => mockStored.get(key) ?? null,
  setItem: async (key: string, value: string) => {
    if (mockWrite.isRefused) return new Promise<boolean>((resolve) => mockWrite.held.push(() => resolve(false)));
    mockStored.set(key, value);
    return true;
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

async function refuseHeldWrites() {
  while (mockWrite.held.length > 0) {
    await act(async () => mockWrite.held.shift()?.());
    await settle();
  }
}

beforeEach(() => {
  mockStored.clear();
  mockStored.set(STORAGE_KEYS.notificationSettings, JSON.stringify(DEFAULT_NOTIFICATION_SETTINGS));
  mockWrite.isRefused = false;
  mockWrite.held = [];
  useSettingsStore.getState().reset();
});

afterEach(() => unmountAll());

const errorToasts = () =>
  showToast.mock.calls.filter(([input]) => input.message === en.notifications.saveFailed).length;
let showToast: jest.SpyInstance<void, [toastStore.ToastInput]>;
beforeEach(() => {
  showToast = jest.spyOn(toastStore, 'showToast');
});
afterEach(() => showToast.mockRestore());

test('two refused saves still saving together show one toast', async () => {
  const tree = await render();
  mockWrite.isRefused = true;

  await turnOff(tree, MEAL);
  await turnOff(tree, WORKOUT);
  await settle();
  await refuseHeldWrites();

  expect(errorToasts()).toBe(1);
});

test('each refused save on its own shows its own toast once', async () => {
  const tree = await render();
  mockWrite.isRefused = true;

  await turnOff(tree, MEAL);
  await refuseHeldWrites();
  expect(errorToasts()).toBe(1);

  await turnOff(tree, WORKOUT);
  await refuseHeldWrites();
  expect(errorToasts()).toBe(2);
});

test('a refused save shows the notifications error, not the food one', async () => {
  const tree = await render();
  mockWrite.isRefused = true;

  await turnOff(tree, MEAL);
  await refuseHeldWrites();

  expect(toastStore.useToastStore.getState().current?.message).toBe(en.notifications.saveFailed);
});
