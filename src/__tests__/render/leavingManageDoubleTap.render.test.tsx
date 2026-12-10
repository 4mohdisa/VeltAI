// Thinking of leaving (src/app/profile/leaving.tsx): Manage subscription opens Apple's page
// once. A second tap before the first had opened it used to open the page again, as the
// Subscription screen's own button did before its guard.
import { Linking } from 'react-native';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import LeavingScreen from '@/app/profile/leaving';
import { APPLE_SUBSCRIPTIONS_URL } from '@/lib/billing/subscriptionLinks';
import en from '@/lib/i18n/locales/en.json';
import { __resetForTests, setQueueAccount } from '@/lib/offline/queue';
import { act, buttonWithTitle, renderScreen } from './helpers';

// The same mocks as leavingScreen.render.test.tsx.
jest.mock('@/lib/api', () => ({
  api: { retention: { summary: () => Promise.resolve({ meals_last_30_days: 3, workouts_last_30_days: 2, current_streak_days: 1 }) } },
}));
jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const settle = () =>
  act(async () => {
    await new Promise((r) => setImmediate(r));
  });

test('two quick taps on Manage subscription open the page once, and a later tap opens it again', async () => {
  await __resetForTests();
  await setQueueAccount('user-a');
  const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <LeavingScreen />
    </SafeAreaProvider>,
  );
  await settle();

  const manage = buttonWithTitle(tree, en.subscription.manage)!.props.onPress as () => void;
  act(() => {
    manage();
    manage();
  });
  await settle();
  // Was 2: the second tap opened Apple's page again.
  expect(openURL.mock.calls).toEqual([[APPLE_SUBSCRIPTIONS_URL]]);

  act(() => (buttonWithTitle(tree, en.subscription.manage)!.props.onPress as () => void)());
  await settle();
  expect(openURL).toHaveBeenCalledTimes(2);
});
