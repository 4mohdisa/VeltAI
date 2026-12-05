// PHASE4_ROWS.md row 31: the insights feed (src/app/insights.tsx, InsightCard, useInsights) closed
// while its read is open. A reply that lands after the screen closed shows, opens and navigates nothing.
// Real screen and hooks; the api, the consent check, the paywall and analytics are mocked.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import InsightsScreen from '@/app/insights';
import { useToastStore } from '@/components/display/toastStore';
import { hasAiConsent } from '@/lib/ai/consent';
import { ApiError } from '@/lib/api';
import { presentPaywall } from '@/lib/billing/purchases';
import { setQueueAccount } from '@/lib/offline/queue';
import { act, renderScreen, unmountAll } from './helpers';

const mockGetInsights = jest.fn();
const mockGetProfile = jest.fn();
jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  api: {
    ...jest.requireActual('@/lib/api').api,
    ai: {
      getInsights: () => mockGetInsights(),
      getAnomalies: () => Promise.resolve([]),
      getProfile: () => mockGetProfile(),
    },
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

const INSIGHT = {
  id: 'i1',
  title: 'Iron',
  body: 'Your iron is low this week.',
  type: 'nutrition',
  created_at: '2026-12-05T09:00:00Z',
};

const settleAfter = (step: () => unknown) =>
  act(async () => {
    await step();
    await new Promise((r) => setImmediate(r));
  });

beforeEach(async () => {
  mockGetInsights.mockReset();
  mockGetProfile.mockReset();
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

test.each([
  ['an answer', (answer: (v: unknown) => void) => answer([INSIGHT])],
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
])('%s that lands after the feed closed shows, opens and navigates nothing', async (_label, end) => {
  let answer: (v: unknown) => void = () => undefined;
  let fail: (e: Error) => void = () => undefined;
  const reply = () =>
    new Promise((resolve, reject) => {
      answer = resolve;
      fail = reject;
    });
  mockGetInsights.mockImplementationOnce(reply);
  mockGetProfile.mockReturnValueOnce(new Promise(() => undefined));
  renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <InsightsScreen />
    </SafeAreaProvider>,
  );
  await settleAfter(() => undefined);
  expect(mockGetInsights).toHaveBeenCalledTimes(1);

  unmountAll();
  await settleAfter(() => end(answer, fail));

  expect(router.push).not.toHaveBeenCalled();
  expect(router.replace).not.toHaveBeenCalled();
  expect(router.back).not.toHaveBeenCalled();
  expect(useToastStore.getState().current).toBeNull();
  expect(presentPaywall).not.toHaveBeenCalled();
});

test('a consent read (no consent) that lands after the screen closed opens no consent screen', async () => {
  let answer: (ok: boolean) => void = () => undefined;
  jest.mocked(hasAiConsent).mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
  renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <InsightsScreen />
    </SafeAreaProvider>,
  );
  unmountAll();
  await settleAfter(() => answer(false));

  expect(router.replace).not.toHaveBeenCalled();
  expect(mockGetInsights).not.toHaveBeenCalled();
});
