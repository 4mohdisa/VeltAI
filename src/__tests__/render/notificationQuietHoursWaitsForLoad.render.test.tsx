// Row 31: the quiet hours row opened its sheet while the saved notification settings were
// still being read, so a time picked there was dropped. The row is disabled until the read
// settles. Storage is an in-memory map whose read is held open by the test.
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

test('the quiet hours row opens nothing while the saved settings load, and opens its sheet once they have', async () => {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <NotificationSettingsList />
    </SafeAreaProvider>,
  );
  await settle();
  // The row's host node, pressed through its own handler, which respects disabled as a real tap does.
  const pressRow = () =>
    act(async () => {
      const [host] = findAll(
        tree,
        (p) => typeof p.onClick === 'function' && String(p.accessibilityLabel).startsWith(en.notifications.quietHours.label),
      );
      (host.props.onClick as (e: object) => void)({});
    });
  const sheetOpen = () => findAll(tree, (p) => p.testID === 'quiet-hours-sheet' && p.visible === true).length > 0;

  await pressRow();
  await settle();
  expect(sheetOpen()).toBe(false);
  expect(mockSetItem).toHaveBeenCalledTimes(0);

  await act(async () => mockReleaseRead(null));
  await settle();
  await pressRow();
  await settle();
  expect(sheetOpen()).toBe(true);
});
