// Ask Lume (src/app/ai-query.tsx) with no AI consent yet: Send opens the consent screen once
// per visit. The send guard is freed as soon as consent is found missing, so a second tap
// before the consent screen covers this one used to push it a second time.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import AIQueryScreen from '@/app/ai-query';
import { act, findAll, renderScreen } from './helpers';

jest.mock('@/lib/ai/consent', () => ({ hasAiConsent: jest.fn(() => Promise.resolve(false)) }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

test('two taps on Send without consent open the consent screen once', async () => {
  jest.mocked(router.push).mockClear();
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <AIQueryScreen />
    </SafeAreaProvider>,
  );
  const input = findAll(tree, (p) => p.accessibilityLabel === 'Ask a question')[0];
  act(() => (input.props.onChangeText as (t: string) => void)("How's my protein?"));
  const tap = () =>
    act(async () => {
      (findAll(tree, (p) => p.accessibilityLabel === 'Send')[0].props.onPress as () => void)();
      await new Promise((r) => setImmediate(r));
    });

  await tap();
  await tap();

  // Was 2: the second tap pushed /ai-consent again.
  expect(jest.mocked(router.push).mock.calls.filter(([href]) => href === '/ai-consent')).toHaveLength(1);
});
