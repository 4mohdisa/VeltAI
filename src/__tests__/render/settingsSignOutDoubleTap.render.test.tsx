// Settings (src/app/profile/index.tsx): Sign out asks once. A second tap before the
// confirm was answered used to raise a second confirm, left over the sign-in screen
// after the first one signed the user out.
import { Alert, type AlertButton } from 'react-native';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import ProfileScreen from '@/app/profile/index';
import en from '@/lib/i18n/locales/en.json';
import { act, findAll, renderScreen } from './helpers';

// The same mocks as settingsPrivacyLink.render.test.tsx.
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

const mockDispatch = jest.fn();
jest.mock('@/lib/auth/appState', () => ({
  useAppState: () => ({ dispatch: mockDispatch }),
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

test('two quick taps on Sign out ask once, and Cancel lets it ask again', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ProfileScreen />
    </SafeAreaProvider>,
  );
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
  const signOut = findAll(tree, (p) => p.accessibilityRole === 'button' && p.accessibilityLabel === en.profile.signOut)[0].props
    .onPress as () => void;
  act(() => {
    signOut();
    signOut();
  });
  // Was 2: the second tap raised another confirm.
  expect(alert).toHaveBeenCalledTimes(1);

  const buttons = alert.mock.calls[0][2] as AlertButton[];
  act(() => buttons.find((b) => b.style === 'cancel')?.onPress?.());
  act(() => signOut());
  expect(alert).toHaveBeenCalledTimes(2);

  act(() => (alert.mock.calls[1][2] as AlertButton[]).find((b) => b.style === 'destructive')?.onPress?.());
  expect(mockDispatch.mock.calls).toEqual([[{ type: 'SIGN_OUT' }]]);
});
