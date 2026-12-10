// Row 31: the Notifications list shows the default switches until the saved settings are
// read. A tap in that window used to save the defaults over the saved settings. The switches
// are disabled and save nothing until the read settles. Storage is an in-memory map whose
// read is held open by the test.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import { NotificationSettingsList } from '@/components/domain/NotificationSettingsList';
import en from '@/lib/i18n/locales/en.json';
import { useSettingsStore } from '@/lib/settings/store';
import { act, findAll, renderScreen } from './helpers';

jest.mock('@/lib/notifications/device', () => ({
  notificationPermission: jest.fn(async () => false),
  applySchedule: jest.fn(async () => undefined),
}));
jest.mock('@/lib/notifications/permissions', () => ({ requestNotificationPermission: jest.fn() }));
jest.mock('@/lib/data/hooks', () => ({ fetchWeekLogs: async () => [] }));

const mockSetItem = jest.fn(async (_key: string, _value: string) => true);
let mockReleaseRead: (raw: string | null) => void = () => undefined;
jest.mock('@/lib/storage/secureStore', () => ({
  ...jest.requireActual('@/lib/storage/secureStore'),
  getItem: async () => null,
  readItem: () => new Promise<string | null>((resolve) => (mockReleaseRead = resolve)),
  setItem: (key: string, value: string) => mockSetItem(key, value),
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const settle = () =>
  act(async () => {
    await new Promise((r) => setImmediate(r));
  });

beforeEach(() => {
  mockSetItem.mockClear();
  useSettingsStore.getState().reset();
});

test('a switch saves nothing while the saved settings load, and saves once they have', async () => {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <NotificationSettingsList />
    </SafeAreaProvider>,
  );
  await settle();
  const workout = () =>
    findAll(tree, (p) => p.accessibilityRole === 'switch' && p.accessibilityLabel === en.notifications.workout_reminder.label)[0];

  expect(workout().props.disabled).toBe(true);
  await act(async () => workout().props.onValueChange(false));
  await settle();
  expect(mockSetItem).toHaveBeenCalledTimes(0);
  expect(useSettingsStore.getState().notifications.enabled.workout_reminder).toBe(true);

  await act(async () => mockReleaseRead(null));
  await settle();
  expect(workout().props.disabled).toBe(false);
  await act(async () => workout().props.onValueChange(false));
  await settle();
  expect(mockSetItem.mock.calls.length > 0).toBe(true);
  expect(useSettingsStore.getState().notifications.enabled.workout_reminder).toBe(false);
});
