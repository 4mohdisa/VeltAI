// PHASE4_ROWS.md row 11 step 4: the Apple Health switch on the main Settings list
// (src/app/profile/index.tsx). It is there only when the native HealthKit module is,
// it shows the stored setting, turning it on asks to
// read once before the setting turns on (a failed or denied request leaves it off
// with the connect error), and turning it off asks nothing and forgets what was asked. Runs against a fake native module, no network.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import ProfileScreen from '@/app/profile/index';
import { useToastStore } from '@/components/display/toastStore';
import { __setNativeModule, type NativeHealthModule } from '@/lib/health/appleHealth';
import { appleHealthProvider } from '@/lib/health/appleHealthProvider';
import en from '@/lib/i18n/locales/en.json';
import { useSettingsStore } from '@/lib/settings/store';
import { act, findAll, renderScreen } from './helpers';

jest.mock('@/lib/api', () => ({
  api: { profile: { export: jest.fn() } },
}));

jest.mock('@/lib/data', () => ({
  useUserProfile: () => ({ name: 'Sam' }),
  useGym: () => ({
    data: { streak: { current: 0, longest: 0, totalGymDays: 0, freezesAvailable: 0 } },
    error: null,
    refetch: jest.fn(),
  }),
}));

jest.mock('@/components/domain/StreakCounter', () => ({ StreakCounter: () => null }));

jest.mock('@/lib/auth/appState', () => ({
  useAppState: () => ({ dispatch: jest.fn() }),
}));

jest.mock('@/lib/billing/purchases', () => ({
  hasProEntitlement: () => false,
  isBillingEnabled: () => false,
  restorePurchases: jest.fn(),
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const requestPermissions = jest.fn(async (): Promise<boolean> => true);
const fakeNative: NativeHealthModule = {
  isAvailable: () => true,
  requestPermissions,
  getSteps: async () => 0,
  getActiveEnergy: async () => 0,
  getBodyMass: async () => [],
  getWorkouts: async () => [],
};

beforeEach(() => {
  requestPermissions.mockReset().mockImplementation(async () => true);
  useToastStore.getState().dismiss();
  __setNativeModule(fakeNative);
  appleHealthProvider.resetRequested();
  useSettingsStore.getState().reset();
});

afterEach(() => __setNativeModule(null));

async function render() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ProfileScreen />
    </SafeAreaProvider>,
  );
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
  return tree;
}

const healthSwitch = (tree: Awaited<ReturnType<typeof render>>) =>
  findAll(tree, (p) => p.accessibilityRole === 'switch' && p.accessibilityLabel === en.settings.appleHealth)[0];

test('the switch is hidden when the native module is missing, the rest of the list stays', async () => {
  __setNativeModule(null);
  const tree = await render();
  expect(healthSwitch(tree)).toBeUndefined();
  expect(findAll(tree, (p) => p.accessibilityHint === en.settings.appleHealthHint)).toEqual([]);
  expect(findAll(tree, (p) => p.accessibilityLabel === en.profile.connectedApps).length).toBeGreaterThan(0);
});

test('the switch shows the stored setting on mount, with its hint', async () => {
  const off = healthSwitch(await render());
  expect(off.props.value).toBe(false);
  expect(off.props.accessibilityHint).toBe(en.settings.appleHealthHint);

  act(() => {
    useSettingsStore.getState().setAppleHealthEnabled(true);
  });
  expect(healthSwitch(await render()).props.value).toBe(true);
});

test('turning the switch on asks to read once, then turns the setting on', async () => {
  const tree = await render();
  await act(async () => {
    healthSwitch(tree).props.onValueChange(true);
  });
  expect(requestPermissions).toHaveBeenCalledTimes(1);
  expect(useSettingsStore.getState().appleHealthEnabled).toBe(true);
  expect(await appleHealthProvider.getAuthorization('bodyMass')).toBe('requested');
  expect(healthSwitch(tree).props.value).toBe(true);
});

test.each([
  ['fails', () => requestPermissions.mockImplementation(async () => {
    throw new Error('HealthKit');
  })],
  ['is denied', () => requestPermissions.mockImplementation(async () => false)],
])('when the permission request %s, the switch stays off and the connect error shows', async (_case, arrange) => {
  arrange();
  const tree = await render();
  await act(async () => {
    healthSwitch(tree).props.onValueChange(true);
  });
  expect(requestPermissions).toHaveBeenCalledTimes(1);
  expect(useSettingsStore.getState().appleHealthEnabled).toBe(false);
  expect(healthSwitch(tree).props.value).toBe(false);
  expect(useToastStore.getState().current).toMatchObject({
    message: en.profile.integrations.connectFailed.replace('{{name}}', en.settings.appleHealth),
    tone: 'error',
  });
});

test('turning the switch off asks nothing and clears the requested status', async () => {
  await appleHealthProvider.requestRead(['steps']);
  requestPermissions.mockClear();
  useSettingsStore.getState().setAppleHealthEnabled(true);
  const tree = await render();
  await act(async () => {
    healthSwitch(tree).props.onValueChange(false);
  });
  expect(requestPermissions).not.toHaveBeenCalled();
  expect(useSettingsStore.getState().appleHealthEnabled).toBe(false);
  expect(await appleHealthProvider.getAuthorization('steps')).toBe('not_determined');
  expect(healthSwitch(tree).props.value).toBe(false);
});

test('the switch row shows the neutral link icon, never a heart or health glyph', async () => {
  let row = healthSwitch(await render());
  const iconNames = () => [...new Set(row.findAll((n) => typeof n.props.name === 'string').map((n) => String(n.props.name)))];
  while (iconNames().length === 0) row = row.parent!;
  expect(iconNames()).toContain('link-outline');
  expect(iconNames().filter((n) => /heart|health|apple/i.test(n)).length).toBe(0);
});

test('no Settings row shows a heart: Thinking of leaving has the calendar icon, Apple Health the link icon', async () => {
  const tree = await render();
  const iconNames = (row: ReturnType<typeof healthSwitch>) =>
    [...new Set(row.findAll((n) => typeof n.props.name === 'string').map((n) => String(n.props.name)))].join(',');
  const leaving = findAll(tree, (p) => p.accessibilityRole === 'button' && p.accessibilityLabel === en.subscription.leaving.settingsRow)[0];
  let health = healthSwitch(tree);
  while (iconNames(health) === '') health = health.parent!;
  expect(iconNames(leaving)).toContain('calendar-outline');
  expect(iconNames(health)).toContain('link-outline');
  expect(findAll(tree, (p) => typeof p.name === 'string' && /heart/i.test(p.name)).length).toBe(0);
});
