// PHASE4_ROWS.md row 31: the morning brief card (MorningBriefCard, useMorningBrief) closed while
// its consent check or brief read is open. Nothing that lands after it closed fetches, marks,
// counts, shows, opens or navigates. Real card and hook; the api, the consent check, the
// paywall and analytics are mocked.
import { router } from 'expo-router';

import { MorningBriefCard } from '@/components/ai';
import { useToastStore } from '@/components/display/toastStore';
import { hasAiConsent } from '@/lib/ai/consent';
import { track } from '@/lib/analytics';
import { ApiError } from '@/lib/api';
import { presentPaywall } from '@/lib/billing/purchases';
import { setQueueAccount } from '@/lib/offline/queue';
import { act, renderScreen, unmountAll } from './helpers';

const mockGetMorningBrief = jest.fn();
const mockMarkBriefShown = jest.fn();
jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  api: {
    ...jest.requireActual('@/lib/api').api,
    ai: {
      getMorningBrief: () => mockGetMorningBrief(),
      markBriefShown: (id: string) => mockMarkBriefShown(id),
      markBriefEngaged: () => Promise.resolve(),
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

const BRIEF = {
  id: 'b1',
  brief: 'You hit your protein goal yesterday. Keep it up today.',
  brief_date: '2026-12-06',
  category: null,
  engaged: false,
};

const settleAfter = (step: () => unknown) =>
  act(async () => {
    await step();
    await new Promise((r) => setImmediate(r));
  });

function expectNothingAfterClosing() {
  expect(mockMarkBriefShown).not.toHaveBeenCalled();
  expect(track).not.toHaveBeenCalled();
  expect(router.push).not.toHaveBeenCalled();
  expect(router.replace).not.toHaveBeenCalled();
  expect(router.back).not.toHaveBeenCalled();
  expect(useToastStore.getState().current).toBeNull();
  expect(presentPaywall).not.toHaveBeenCalled();
}

beforeEach(async () => {
  mockGetMorningBrief.mockReset();
  mockMarkBriefShown.mockReset().mockResolvedValue(undefined);
  jest.mocked(hasAiConsent).mockReset().mockResolvedValue(true);
  jest.mocked(track).mockClear();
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
  ['an answer', (answer: (v: unknown) => void) => answer(BRIEF)],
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
])('%s that lands after the card closed marks, shows, opens and navigates nothing', async (_label, end) => {
  let answer: (v: unknown) => void = () => undefined;
  let fail: (e: Error) => void = () => undefined;
  mockGetMorningBrief.mockReturnValueOnce(
    new Promise((resolve, reject) => {
      answer = resolve;
      fail = reject;
    }),
  );
  renderScreen(<MorningBriefCard />);
  await settleAfter(() => undefined);
  expect(mockGetMorningBrief).toHaveBeenCalledTimes(1);

  unmountAll();
  await settleAfter(() => end(answer, fail));

  expectNothingAfterClosing();
});

test.each([true, false])('a consent check (%s) that lands after the card closed fetches nothing', async (ok) => {
  let answer: (ok: boolean) => void = () => undefined;
  jest.mocked(hasAiConsent).mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
  mockGetMorningBrief.mockResolvedValue(BRIEF);
  renderScreen(<MorningBriefCard />);
  unmountAll();
  await settleAfter(() => answer(ok));

  expect(mockGetMorningBrief).not.toHaveBeenCalled();
  expectNothingAfterClosing();
});
