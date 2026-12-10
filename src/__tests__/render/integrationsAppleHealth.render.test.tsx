// PHASE4_ROWS.md row 41, Apple Health part: the Apple Health card on Connected apps
// (src/app/profile/integrations.tsx). Unavailable without HealthKit, Not connected
// with a Connect button that asks to read before the setting turns on, Connected
// with a Disconnect button that turns it off and forgets what was asked. A failed or
// denied permission request leaves it off with the connect error; a failed read shows
// no data. A fake native module, no network.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import IntegrationsScreen from '@/app/profile/integrations';
import { useToastStore } from '@/components/display/toastStore';
import { getHealthProvider } from '@/lib/health';
import { __setNativeModule, type NativeHealthModule } from '@/lib/health/appleHealth';
import { appleHealthProvider } from '@/lib/health/appleHealthProvider';
import en from '@/lib/i18n/locales/en.json';
import { useSettingsStore } from '@/lib/settings/store';
import { act, allText, buttonWithTitle, renderScreen } from './helpers';

jest.mock('@/components/display', () => ({
  ...jest.requireActual('@/components/display'),
  Skeleton: () => null,
}));

jest.mock('@/lib/api', () => ({
  api: {
    integrations: {
      list: jest.fn(async () => []),
      connectStrava: jest.fn(),
      connectWhoop: jest.fn(),
      syncStrava: jest.fn(),
      syncWhoop: jest.fn(),
      disconnect: jest.fn(),
    },
  },
  ApiError: class ApiError extends Error {},
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const RANGE = { start: new Date('2026-11-20T00:00:00Z'), end: new Date('2026-11-27T23:59:59Z') };
const WEIGHT = { at: '2026-11-25T07:00:00Z', kg: 72.4 };
const STRINGS = en.profile.integrations;

const requestPermissions = jest.fn(async (): Promise<boolean> => true);
const getBodyMass = jest.fn(async (): Promise<(typeof WEIGHT)[]> => [WEIGHT]);
const fakeNative: NativeHealthModule = {
  isAvailable: () => true,
  requestPermissions,
  getSteps: async () => 0,
  getActiveEnergy: async () => 0,
  getBodyMass,
  getWorkouts: async () => [],
};

beforeEach(() => {
  requestPermissions.mockReset().mockImplementation(async () => true);
  useToastStore.getState().dismiss();
  getBodyMass.mockReset().mockImplementation(async () => [WEIGHT]);
  appleHealthProvider.resetRequested();
  useSettingsStore.getState().reset();
  __setNativeModule(fakeNative);
});

afterEach(() => __setNativeModule(null));

async function render() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <IntegrationsScreen />
    </SafeAreaProvider>,
  );
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
  return tree;
}

const press = async (button: ReturnType<typeof buttonWithTitle>) => {
  await act(async () => {
    button!.props.onPress();
  });
};

test('unavailable: the card says so, offers no button, and is left out of the count', async () => {
  __setNativeModule(null);
  const tree = await render();
  const text = allText(tree);
  expect(text).toContain(en.settings.appleHealth);
  expect(text).toContain(STRINGS.appleHealthUnavailable);
  expect(text).toContain('Nothing connected');
  expect(buttonWithTitle(tree, 'Connect Apple Health')).toBeUndefined();
  expect(buttonWithTitle(tree, 'Disconnect')).toBeUndefined();
});

test('not connected: Connect asks to read once, then the card reads Connected and counts', async () => {
  const tree = await render();
  expect(allText(tree)).toContain(STRINGS.appleHealthBlurb);
  expect(requestPermissions).not.toHaveBeenCalled();

  await press(buttonWithTitle(tree, 'Connect Apple Health'));

  expect(requestPermissions).toHaveBeenCalledTimes(1);
  expect(useSettingsStore.getState().appleHealthEnabled).toBe(true);
  expect(allText(tree)).toContain('1 of 3 connected');
  expect(buttonWithTitle(tree, 'Disconnect')).toBeDefined();
  expect(await getHealthProvider().readBodyMass(RANGE)).toEqual([WEIGHT]);
});

test('connected: Disconnect asks nothing, turns the setting off and forgets what was asked', async () => {
  await appleHealthProvider.requestRead(['bodyMass']);
  requestPermissions.mockClear();
  useSettingsStore.getState().setAppleHealthEnabled(true);
  const tree = await render();
  expect(allText(tree)).toContain('1 of 3 connected');

  await press(buttonWithTitle(tree, 'Disconnect'));

  expect(requestPermissions).not.toHaveBeenCalled();
  expect(useSettingsStore.getState().appleHealthEnabled).toBe(false);
  expect(await appleHealthProvider.getAuthorization('bodyMass')).toBe('not_determined');
  expect(buttonWithTitle(tree, 'Connect Apple Health')).toBeDefined();
});

test.each([
  ['fails', () => requestPermissions.mockImplementation(async () => {
    throw new Error('HealthKit');
  })],
  ['is denied', () => requestPermissions.mockImplementation(async () => false)],
])('when the permission request %s, the setting stays off and the connect error shows', async (_case, arrange) => {
  arrange();
  const tree = await render();
  await press(buttonWithTitle(tree, 'Connect Apple Health'));

  expect(requestPermissions).toHaveBeenCalledTimes(1);
  expect(useSettingsStore.getState().appleHealthEnabled).toBe(false);
  expect(useToastStore.getState().current).toMatchObject({
    message: STRINGS.connectFailed.replace('{{name}}', en.settings.appleHealth),
    tone: 'error',
  });
  expect(allText(tree)).not.toContain('1 of 3 connected');
  expect(buttonWithTitle(tree, 'Connect Apple Health')).toBeDefined();
});

test('a read error gives no data instead of an error', async () => {
  getBodyMass.mockImplementation(async () => {
    throw new Error('HealthKit');
  });
  useSettingsStore.getState().setAppleHealthEnabled(true);
  await render();
  expect(await getHealthProvider().readBodyMass(RANGE)).toBeNull();
});

// Apple asks apps not to make a graphic that stands for the Health app, so the card carries
// the app's neutral link icon: no heart, and no image file of any kind.
test('the card shows the neutral link icon, no heart and no image asset', async () => {
  const tree = await render();
  const row = tree.root.findAll((n) => typeof n.type !== 'string' && n.props.name === en.settings.appleHealth)[0].parent!;
  const iconNames = row
    .findAll((n) => typeof n.type !== 'string' && typeof n.props.name === 'string' && typeof n.props.size === 'number')
    .map((n) => n.props.name as string);

  expect(iconNames).toContain('link-outline');
  expect(iconNames.filter((name) => /heart|health|apple/i.test(name))).toEqual([]);
  expect(row.findAll((n) => n.props.source !== undefined).length).toBe(0);
});
