// Account screen (src/app/profile/account.tsx), the Delete account row. Row 31 round 284:
// it pushed on every tap, so a double tap opened Delete Account twice and Back from the
// top copy landed on the second one. It now pushes once per visit, like Profile's row.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import AccountScreen from '@/app/profile/account';
import en from '@/lib/i18n/locales/en.json';
import { setQueueAccount } from '@/lib/offline/queue';
import { act, findAll, renderScreen } from './helpers';

jest.mock('@/lib/api', () => {
  const actual = jest.requireActual('@/lib/api');
  return {
    ...actual,
    api: {
      ...actual.api,
      profile: { get: jest.fn(async () => ({ display_name: 'Sam', email: 'sam@example.com', avatar_url: null })), update: jest.fn() },
      onboarding: { get: jest.fn(async () => null) },
    },
  };
});

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

beforeEach(() => setQueueAccount('user-a'));

afterEach(() => act(() => setQueueAccount(null)));

test('a double tap on Delete account opens Delete Account once', async () => {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <AccountScreen />
    </SafeAreaProvider>,
  );
  await act(async () => {});
  const row = findAll(
    tree,
    (p) => p.accessibilityRole === 'button' && p.accessibilityLabel === en.settings.accountDetails.deleteAccount,
  )[0];
  expect(row).toBeDefined();
  await act(async () => {
    row.props.onPress();
    row.props.onPress();
  });
  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith('/profile/delete-account');
});
