// Ask Lume (src/app/ai-query.tsx): a 402 Pro refusal opens the paywall through the real
// ask() in src/lib/data/aiBrain.ts. Back on the screen, the typed question is in the input
// again and no "no answer" message stands for a question the server never answered.
// The paywall prompt is mocked; no network is called.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import AIQueryScreen from '@/app/ai-query';
import { handleUpgradeRequired } from '@/lib/billing/upgradePrompt';
import en from '@/lib/i18n/locales/en.json';
import { act, allText, findAll, renderScreen } from './helpers';

const mockQuery = jest.fn();
jest.mock('@/lib/api', () => ({
  ApiError: jest.requireActual<typeof import('@/lib/api')>('@/lib/api').ApiError,
  api: { ai: { query: (...args: unknown[]) => mockQuery(...args) } },
}));

jest.mock('@/lib/ai/consent', () => ({
  hasAiConsent: jest.fn(() => Promise.resolve(true)),
}));

jest.mock('@/lib/billing/upgradePrompt', () => ({
  isUpgradeRequired: jest.requireActual('@/lib/billing/upgradePrompt').isUpgradeRequired,
  handleUpgradeRequired: jest.fn(() => Promise.resolve(true)),
}));

const { ApiError } = jest.requireActual<typeof import('@/lib/api')>('@/lib/api');

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const QUESTION = "How's my protein this week?";

test('a Pro refusal opens the paywall, keeps the question and shows no "no answer" message', async () => {
  mockQuery.mockRejectedValueOnce(
    new ApiError(402, 'This feature is part of Lume Pro.', { upgradeRequired: true, reason: 'trial_ended' }),
  );
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <AIQueryScreen />
    </SafeAreaProvider>,
  );
  const input = () => findAll(tree, (p) => p.accessibilityLabel === en.aiQuery.inputLabel)[0];
  act(() => (input().props.onChangeText as (t: string) => void)(QUESTION));
  await act(async () => {
    (findAll(tree, (p) => p.accessibilityLabel === en.feedback.send)[0].props.onPress as () => void)();
    await new Promise((r) => setImmediate(r));
  });

  expect(handleUpgradeRequired).toHaveBeenCalledTimes(1);
  expect(input().props.value).toBe(QUESTION);
  expect(allText(tree)).not.toContain(en.aiQueryAnswer.empty);
  expect(allText(tree)).toContain(en.aiQuery.emptyPrompt);
});
