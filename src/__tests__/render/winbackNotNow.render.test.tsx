// PHASE4_ROWS.md row 31: Win back opened with nothing behind it (a deep link or a
// notification tap) still has a way out. Not now leaves through closeOrFallback to
// Subscription, the screen's own exit, instead of a router.back() that goes nowhere.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import WinbackScreen from '@/app/profile/winback';
import en from '@/lib/i18n/locales/en.json';
import { getOfferings } from '@/lib/purchases/revenuecat';
import { act, buttonWithTitle, renderScreen } from './helpers';

const mockCanGoBack = jest.fn();
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => mockCanGoBack() },
  useFocusEffect: (cb: () => void) => jest.requireActual<typeof import('react')>('react').useEffect(cb, [cb]),
}));
jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  useServerEntitlement: () => ({ isActive: false, status: 'expired' }),
}));
jest.mock('@/lib/purchases/revenuecat', () => ({ getOfferings: jest.fn() }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

async function pressNotNow() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <WinbackScreen />
    </SafeAreaProvider>,
  );
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
  await act(async () => {
    (buttonWithTitle(tree, en.subscription.winback.notNow)!.props.onPress as () => void)();
  });
}

beforeEach(() => {
  jest.mocked(getOfferings).mockReset().mockResolvedValue([]);
});

test('with nothing behind it, Not now goes to Subscription', async () => {
  mockCanGoBack.mockReturnValue(false);
  await pressNotNow();
  expect(router.back).not.toHaveBeenCalled();
  expect(router.replace).toHaveBeenCalledWith('/profile/subscription');
});

test('with a screen behind it, Not now goes back', async () => {
  mockCanGoBack.mockReturnValue(true);
  await pressNotNow();
  expect(router.back).toHaveBeenCalledTimes(1);
  expect(router.replace).not.toHaveBeenCalled();
});
