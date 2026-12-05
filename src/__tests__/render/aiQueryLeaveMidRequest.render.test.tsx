// PHASE4_ROWS.md row 31: Ask Lume (src/app/ai-query.tsx) closed while a question is open.
// A consent read or a reply that lands after the screen closed sends, opens and shows nothing.
// Real screen, hook and queue; the api, the consent check and analytics are mocked.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import AIQueryScreen from '@/app/ai-query';
import { useToastStore } from '@/components/display/toastStore';
import { hasAiConsent } from '@/lib/ai/consent';
import { ApiError } from '@/lib/api';
import { presentPaywall } from '@/lib/billing/purchases';
import en from '@/lib/i18n/locales/en.json';
import { setQueueAccount } from '@/lib/offline/queue';
import { act, findAll, renderScreen, unmountAll } from './helpers';

const mockQuery = jest.fn();
jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  api: {
    ...jest.requireActual('@/lib/api').api,
    ai: { query: (...args: unknown[]) => mockQuery(...args) },
  },
}));

jest.mock('@/lib/ai/consent', () => ({ hasAiConsent: jest.fn() }));
jest.mock('@/lib/billing/purchases', () => ({
  isBillingEnabled: () => true,
  presentPaywall: jest.fn().mockResolvedValue('cancelled'),
}));
jest.mock('@/lib/analytics', () => ({ ...jest.requireActual('@/lib/analytics'), track: jest.fn() }));
jest.mock('@/components/display/LoadingSkeleton', () => ({
  Skeleton: () => null,
  SkeletonList: () => null,
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

type Tree = ReturnType<typeof renderScreen>;

const settleAfter = (step: () => unknown) =>
  act(async () => {
    await step();
    await new Promise((r) => setImmediate(r));
  });

async function askThenLeave() {
  const tree: Tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <AIQueryScreen />
    </SafeAreaProvider>,
  );
  const input = findAll(tree, (p) => p.accessibilityLabel === en.aiQuery.inputLabel)[0];
  act(() => (input.props.onChangeText as (v: string) => void)('Is my iron low?'));
  await settleAfter(() =>
    (findAll(tree, (p) => p.accessibilityLabel === en.feedback.send)[0].props.onPress as () => void)(),
  );
  unmountAll();
}

function expectNothingAfterLeaving() {
  expect(router.push).not.toHaveBeenCalled();
  expect(router.replace).not.toHaveBeenCalled();
  expect(router.back).not.toHaveBeenCalled();
  expect(useToastStore.getState().current).toBeNull();
  expect(presentPaywall).not.toHaveBeenCalled();
}

beforeEach(async () => {
  mockQuery.mockReset();
  jest.mocked(hasAiConsent).mockReset().mockResolvedValue(true);
  jest.mocked(router.push).mockClear();
  jest.mocked(router.replace).mockClear();
  jest.mocked(router.back).mockClear();
  jest.mocked(presentPaywall).mockClear();
  useToastStore.setState({ current: null });
  await setQueueAccount('user-a');
});

afterEach(async () => {
  unmountAll();
  await setQueueAccount(null);
});

test.each([true, false])('a consent read (%s) that lands after leaving sends nothing and opens nothing', async (ok) => {
  let answer: (ok: boolean) => void = () => undefined;
  jest.mocked(hasAiConsent).mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
  await askThenLeave();
  await settleAfter(() => answer(ok));
  expect(mockQuery).not.toHaveBeenCalled();
  expectNothingAfterLeaving();
});

test.each([
  ['an answer', (answer: (v: unknown) => void) => answer({ answer: 'Your iron is low this week.' })],
  ['a failure', (_: unknown, fail: (e: Error) => void) => fail(new TypeError('Network request failed'))],
  [
    'a daily limit refusal (429)',
    (_: unknown, fail: (e: Error) => void) => fail(new ApiError(429, 'No more.', { code: 'ai_daily_limit_reached' })),
  ],
  ['a consent refusal (403)', (_: unknown, fail: (e: Error) => void) => fail(new ApiError(403, 'ai_consent_required'))],
  [
    'a Pro refusal (402)',
    (_: unknown, fail: (e: Error) => void) =>
      fail(new ApiError(402, 'This feature is part of Lume Pro.', { upgradeRequired: true, reason: 'trial_ended' })),
  ],
])('%s that lands after leaving shows and opens nothing', async (_label, end) => {
  let answer: (v: unknown) => void = () => undefined;
  let fail: (e: Error) => void = () => undefined;
  mockQuery.mockReturnValueOnce(
    new Promise((resolve, reject) => {
      answer = resolve;
      fail = reject;
    }),
  );
  await askThenLeave();
  expect(mockQuery).toHaveBeenCalledTimes(1);
  await settleAfter(() => end(answer, fail));
  expect(mockQuery).toHaveBeenCalledTimes(1);
  expectNothingAfterLeaving();
});
