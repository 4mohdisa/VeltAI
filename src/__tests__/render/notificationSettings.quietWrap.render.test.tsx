// PHASE4_ROWS.md row 31: the quiet hours Starts and Ends steppers
// (src/components/domain/NotificationSettingsList.tsx) wrap past midnight, as quiet
// hours do. A step up from 23:45 gives 00:00 and a step down from 00:00 gives 23:45,
// saved as minutes from midnight. They used to stop at both ends. Storage is an
// in-memory map, as in notificationSettings.render.test.tsx.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import { NotificationSettingsList } from '@/components/domain/NotificationSettingsList';
import en from '@/lib/i18n/locales/en.json';
import { DEFAULT_NOTIFICATION_SETTINGS, type NotificationSettings, type QuietHours } from '@/lib/notifications/types';
import { useSettingsStore } from '@/lib/settings/store';
import { act, findAll, renderScreen } from './helpers';

const mockStored = new Map<string, string>();
jest.mock('@/lib/storage/secureStore', () => ({
  ...jest.requireActual('@/lib/storage/secureStore'),
  readItem: async (key: string) => mockStored.get(key) ?? null,
  setItem: async (key: string, value: string) => {
    mockStored.set(key, value);
    return true;
  },
}));

const KEY = 'lume.notificationSettings';
const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const LAST = 23 * 60 + 45;

const settle = () =>
  act(async () => {
    await new Promise((r) => setImmediate(r));
  });

/** Opens the quiet hours sheet over the saved `quietHours`. */
async function openSheet(quietHours: QuietHours) {
  mockStored.set(KEY, JSON.stringify({ ...DEFAULT_NOTIFICATION_SETTINGS, quietHours }));
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <NotificationSettingsList />
    </SafeAreaProvider>,
  );
  await settle();
  const row = findAll(
    tree,
    (p) => p.accessibilityRole === 'button' && String(p.accessibilityLabel).startsWith(en.notifications.quietHours.label),
  )[0];
  await act(async () => row.props.onPress());
  return tree;
}

type Tree = Awaited<ReturnType<typeof openSheet>>;
const stepper = (tree: Tree, edge: keyof QuietHours) =>
  findAll(tree, (p) => p.testID === `quiet-hours-${edge}` && p.accessibilityRole === 'adjustable')[0];
const saved = () => (JSON.parse(mockStored.get(KEY) ?? 'null') as NotificationSettings).quietHours;

beforeEach(() => {
  mockStored.clear();
  useSettingsStore.getState().reset();
});

describe.each([
  { edge: 'start', action: 'increment', from: { start: LAST, end: 6 * 60 }, to: { start: 0, end: 6 * 60 }, shown: '00:00' },
  { edge: 'start', action: 'decrement', from: { start: 0, end: 6 * 60 }, to: { start: LAST, end: 6 * 60 }, shown: '23:45' },
  { edge: 'end', action: 'increment', from: { start: 22 * 60, end: LAST }, to: { start: 22 * 60, end: 0 }, shown: '00:00' },
  { edge: 'end', action: 'decrement', from: { start: 22 * 60, end: 0 }, to: { start: 22 * 60, end: LAST }, shown: '23:45' },
] as const)('$edge, $action past midnight', ({ edge, action, from, to, shown }) => {
  test('the button is enabled and wraps to the other end', async () => {
    const tree = await openSheet(from);
    const label = action === 'increment' ? en.common.increase : en.common.decrease;
    const button = stepper(tree, edge).findAll((n) => n.props.accessibilityLabel === label && typeof n.props.onPress === 'function')[0];
    expect(button.props.disabled).toBe(false);
    await act(async () => button.props.onPress());
    await settle();
    expect(saved()).toEqual(to);
    expect(stepper(tree, edge).props.accessibilityValue).toEqual({ text: shown });
  });

  test('the VoiceOver action wraps the same way', async () => {
    const tree = await openSheet(from);
    await act(async () => stepper(tree, edge).props.onAccessibilityAction({ nativeEvent: { actionName: action } }));
    await settle();
    expect(saved()).toEqual(to);
  });
});
