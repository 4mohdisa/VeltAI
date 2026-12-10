// Row 11 · getHealthProvider picks HealthKit only when the Apple Health setting is on
// and the native module is present; otherwise the mock. And setAppleHealth turns the
// setting on only for the session that asked.
import { closeQueueSession, setQueueAccount } from '@/lib/offline/queue';
import { useSettingsStore } from '@/lib/settings/store';

import { __setNativeModule, type NativeHealthModule } from './appleHealth';
import { appleHealthProvider } from './appleHealthProvider';
import { getHealthProvider, setAppleHealth } from './index';
import { mockHealthProvider } from './mockProvider';

const fakeNative: NativeHealthModule = {
  isAvailable: () => true,
  requestPermissions: async () => true,
  getSteps: async () => 0,
  getActiveEnergy: async () => 0,
  getBodyMass: async () => [],
  getWorkouts: async () => [],
};

jest.mock('@/lib/storage/secureStore', () => ({
  ...jest.requireActual('@/lib/storage/secureStore'),
  setItem: jest.fn().mockResolvedValue(true),
}));

afterEach(() => {
  __setNativeModule(null);
  appleHealthProvider.resetRequested();
  useSettingsStore.getState().reset();
});

test('the setting off returns the mock, even with the native module present', () => {
  __setNativeModule(fakeNative);
  expect(useSettingsStore.getState().appleHealthEnabled).toBe(false);
  expect(getHealthProvider()).toBe(mockHealthProvider);
});

test('the setting on without the native module returns the mock', () => {
  useSettingsStore.getState().setAppleHealthEnabled(true);
  expect(getHealthProvider()).toBe(mockHealthProvider);
});

test('the setting on with the native module present returns the HealthKit provider', () => {
  useSettingsStore.getState().setAppleHealthEnabled(true);
  __setNativeModule(fakeNative);
  expect(getHealthProvider()).toBe(appleHealthProvider);
});

describe('the permission sheet answered after the session changed', () => {
  /** Asks to turn Apple Health on with the sheet held open; `answer` closes it as shown. */
  async function askWithSheetOpen() {
    let answer = () => undefined as void;
    __setNativeModule({ ...fakeNative, requestPermissions: () => new Promise((resolve) => (answer = () => resolve(true))) });
    await setQueueAccount('user-a');
    return { asked: setAppleHealth(true), answer };
  }

  test.each([
    ['another account signed in', () => setQueueAccount('user-b')],
    ['the user signed out', closeQueueSession],
  ])('%s: the setting stays off and nothing reads as asked', async (_label, leave) => {
    const { asked, answer } = await askWithSheetOpen();
    await leave();
    answer();
    await asked;
    expect(useSettingsStore.getState().appleHealthEnabled).toBe(false);
    expect(await appleHealthProvider.getAuthorization('steps')).toBe('not_determined');
  });

  test('the same session: the setting turns on', async () => {
    const { asked, answer } = await askWithSheetOpen();
    answer();
    await asked;
    expect(useSettingsStore.getState().appleHealthEnabled).toBe(true);
    expect(await appleHealthProvider.getAuthorization('steps')).toBe('requested');
  });
});
