// Privacy (src/app/profile/privacy.tsx) with AI consent off: turning the switch on opens the
// consent screen once per visit. The switch springs back to off at once, so a second flip
// before the consent screen covers this one used to push it a second time.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import PrivacyScreen from '@/app/profile/privacy';
import en from '@/lib/i18n/locales/en.json';
import { setQueueAccount } from '@/lib/offline/queue';
import { act, findAll, renderScreen } from './helpers';

jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  api: {
    ai: { getConsent: jest.fn(async () => ({ consented_at: null })), revokeConsent: jest.fn() },
    profile: { export: jest.fn() },
  },
}));

jest.mock('@/lib/ai/consent', () => ({
  ...jest.requireActual('@/lib/ai/consent'),
  hasAiConsent: jest.fn(() => Promise.resolve(false)),
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

afterEach(async () => {
  await act(() => setQueueAccount(null));
});

test('two flips of the AI switch without consent open the consent screen once', async () => {
  await setQueueAccount('user-a');
  jest.mocked(router.push).mockClear();
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <PrivacyScreen />
    </SafeAreaProvider>,
  );
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
  const flipOn = () =>
    act(async () => {
      const aiSwitch = findAll(
        tree,
        (p) => p.accessibilityRole === 'switch' && p.accessibilityLabel === en.settings.privacyDetails.aiAllow,
      )[0];
      (aiSwitch.props.onValueChange as (v: boolean) => void)(true);
      await new Promise((r) => setImmediate(r));
    });

  await flipOn();
  await flipOn();

  // Was 2: the second flip pushed /ai-consent again.
  expect(jest.mocked(router.push).mock.calls.filter(([href]) => href === '/ai-consent')).toHaveLength(1);
});
