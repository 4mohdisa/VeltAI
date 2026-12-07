// Row 14: the main Settings list (src/app/profile/index.tsx) links to the Privacy
// Policy. Since row 35 its row opens the website page in the in-app browser.
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import ProfileScreen from '@/app/profile/index';
import en from '@/lib/i18n/locales/en.json';
import { LEGAL_URLS } from '@/lib/legal';
import { act, findAll, renderScreen } from './helpers';

jest.spyOn(WebBrowser, 'openBrowserAsync').mockResolvedValue({ type: WebBrowser.WebBrowserResultType.DISMISS });

// The same mocks as settingsHelp.render.test.tsx: loaded profile and streak data
// (so Settings renders its rows, not the skeleton), no animated streak flame, and
// no network, auth or billing.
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

test('the Privacy Policy row in Settings opens the Privacy Policy page', async () => {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ProfileScreen />
    </SafeAreaProvider>,
  );
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
  const row = findAll(tree, (p) => p.accessibilityRole === 'button' && p.accessibilityLabel === en.profile.privacyPolicy)[0];
  expect(row).toBeDefined();
  await act(async () => {
    row.props.onPress();
  });
  expect(WebBrowser.openBrowserAsync).toHaveBeenCalledTimes(1);
  expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith(LEGAL_URLS.privacy);
});

test('a double tap on a Settings row opens it once, and coming back arms it again', async () => {
  const focusCallbacks = new Set<() => void>();
  const focus = jest
    .spyOn(jest.requireMock<typeof import('expo-router')>('expo-router'), 'useFocusEffect')
    .mockImplementation((cb) => {
      focusCallbacks.add(cb as () => void);
    });
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ProfileScreen />
    </SafeAreaProvider>,
  );
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
  const row = findAll(tree, (p) => p.accessibilityRole === 'button' && p.accessibilityLabel === en.settings.support)[0];
  await act(async () => {
    row.props.onPress();
    row.props.onPress();
  });
  expect(router.push).toHaveBeenCalledTimes(1);
  await act(async () => {
    focusCallbacks.forEach((cb) => cb());
  });
  await act(async () => {
    row.props.onPress();
  });
  expect(router.push).toHaveBeenCalledTimes(2);
  focus.mockRestore();
});
