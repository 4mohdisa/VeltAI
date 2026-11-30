// PHASE4_ROWS.md row 31: the paywall waits on the server for the subscription, the stored
// onboarding record and the onboarding post. An answer that comes after a sign-out, or
// after another account signed in, is stored nowhere and opens nothing. Real screen,
// stores and session check; the API is mocked and each answer is held.
import { router } from 'expo-router';

import PaywallScreen from '@/app/onboarding/paywall';
import { showToast } from '@/components/display/toastStore';
import { track } from '@/lib/analytics';
import { resetAllStores } from '@/lib/auth/resetRegistry';
import { useUserStore } from '@/lib/data/userStore';
import en from '@/lib/i18n/locales/en.json';
import { navigate } from '@/lib/nav';
import { __resetForTests, setQueueAccount } from '@/lib/offline/queue';
import { useSettingsStore } from '@/lib/settings/store';
import { getHasCompletedOnboarding } from '@/lib/storage/secureStore';
import { useOnboardingStore } from '@/lib/stores/onboarding';
import { act, buttonWithTitle, renderScreen } from './helpers';

jest.mock('@/lib/billing/purchases', () => ({
  isBillingEnabled: () => true,
  TRIAL_DAYS: 7,
}));
jest.mock('@/lib/purchases/revenuecat', () => ({
  getOfferings: () =>
    Promise.resolve([
      {
        identifier: 'default',
        packages: [
          { identifier: '$rc_monthly', productId: 'monthly', priceString: '$9.99', periodLabel: 'Monthly', trialEligible: false },
        ],
      },
    ]),
  purchasePackage: () => Promise.resolve({ kind: 'purchased' }),
  getEntitlementState: () => Promise.resolve('active'),
  restorePurchases: jest.fn(),
  isEntitledState: jest.requireActual('@/lib/purchases/revenuecat').isEntitledState,
}));
jest.mock('@/components/display/LoadingSkeleton', () => ({ SkeletonList: () => null }));
jest.mock('@/components/display/toastStore', () => ({
  ...jest.requireActual('@/components/display/toastStore'),
  showToast: jest.fn(),
}));
jest.mock('@/lib/nav', () => ({ ...jest.requireActual('@/lib/nav'), navigate: jest.fn() }));
jest.mock('@/lib/analytics', () => ({ ...jest.requireActual('@/lib/analytics'), track: jest.fn() }));

const mockSubscription = jest.fn();
const mockRecord = jest.fn();
const mockPost = jest.fn();
jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  sleep: () => Promise.resolve(),
  api: {
    ...jest.requireActual('@/lib/api').api,
    onboarding: { get: () => mockRecord(), post: () => mockPost() },
    subscription: { get: () => mockSubscription() },
  },
}));

const ACTIVE = { status: 'active', is_active: true, platform: 'ios', plan_interval: 'month', expires_at: null };
const settle = () => act(async () => new Promise((r) => setImmediate(r)));

/** Hold the request, and return what answers it. */
function hold(request: jest.Mock, answer: unknown): () => Promise<void> {
  let respond: () => void = () => undefined;
  request.mockImplementationOnce(() => new Promise((resolve) => (respond = () => resolve(answer))));
  return async () => {
    respond();
    await settle();
  };
}
function answerOnboarding() {
  const store = useOnboardingStore.getState();
  store.setMeasurements({ age: 41, sex: 'male', height_cm: 180, weight_kg: 91 });
  store.setActivity('moderate');
  store.setGoal('lose');
}
async function subscribe() {
  const tree = renderScreen(<PaywallScreen />);
  await settle();
  await act(async () => {
    (buttonWithTitle(tree, en.onboarding.paywall.subscribe)!.props.onPress as () => void)();
  });
  await settle();
}
const stored = async () => ({
  entitlement: useSettingsStore.getState().serverEntitlement,
  profile: useUserStore.getState().profile,
  completed: useOnboardingStore.getState().completed,
  completedFlag: await getHasCompletedOnboarding(),
});

const LEAVES: [string, () => Promise<void>][] = [
  ['a sign-out', () => resetAllStores()],
  ['an expired session', () => resetAllStores({ keepOnboarding: true })],
  [
    'another account signed in',
    async () => {
      await resetAllStores();
      await setQueueAccount(null);
      await setQueueAccount('user-b');
    },
  ],
];

/** Answer after `leave`, and expect nothing stored, sent, opened or said. */
async function expectDropped(leave: () => Promise<void>, answer: () => Promise<void>) {
  await act(leave);
  const before = await stored();
  const [sent, said] = [mockPost.mock.calls.length, jest.mocked(showToast).mock.calls.length];
  await answer();
  expect(await stored()).toEqual(before);
  expect([mockPost.mock.calls.length, jest.mocked(showToast).mock.calls.length]).toEqual([sent, said]);
  expect(navigate).not.toHaveBeenCalled();
  expect(router.replace).not.toHaveBeenCalled();
  expect(track).not.toHaveBeenCalledWith('onboarding_completed');
}

beforeEach(async () => {
  jest.clearAllMocks();
  await resetAllStores();
  await __resetForTests();
  await setQueueAccount('user-a');
  mockSubscription.mockReset().mockResolvedValue(ACTIVE);
  mockRecord.mockReset().mockResolvedValue({ completed: true });
  mockPost.mockReset().mockResolvedValue({});
});

describe('the subscription', () => {
  test('answered for the signed in account is stored', async () => {
    answerOnboarding();
    const answer = hold(mockSubscription, ACTIVE);
    await subscribe();
    expect(useSettingsStore.getState().serverEntitlement).toBeNull();
    await answer();
    expect(useSettingsStore.getState().serverEntitlement).not.toBeNull();
    expect(mockPost).toHaveBeenCalledTimes(1);
  });

  test.each(LEAVES)('answered after %s is dropped', async (_case, leave) => {
    answerOnboarding();
    const answer = hold(mockSubscription, ACTIVE);
    await subscribe();
    await expectDropped(leave, answer);
  });

  test.each(LEAVES)('asked again because it was not active yet, then answered after %s, is dropped', async (_case, leave) => {
    answerOnboarding();
    mockSubscription.mockResolvedValueOnce({ ...ACTIVE, is_active: false });
    const answer = hold(mockSubscription, ACTIVE);
    await subscribe();
    await expectDropped(leave, answer);
  });
});

describe('the onboarding answers', () => {
  test('accepted for the signed in account are stored', async () => {
    answerOnboarding();
    const answer = hold(mockPost, {});
    await subscribe();
    await answer();
    expect(await stored()).toMatchObject({ profile: { age: 41, weightKg: 91 }, completed: true, completedFlag: true });
    expect(navigate).toHaveBeenCalledWith('/onboarding/done');
  });

  test.each(LEAVES)('accepted after %s are dropped', async (_case, leave) => {
    answerOnboarding();
    const answer = hold(mockPost, {});
    await subscribe();
    await expectDropped(leave, answer);
  });
});

describe('the record of a returning user', () => {
  test('answered for the signed in account is stored', async () => {
    const answer = hold(mockRecord, { completed: true });
    await subscribe();
    await answer();
    expect(await stored()).toMatchObject({ completed: true, completedFlag: true });
    expect(router.replace).toHaveBeenCalledWith('/(tabs)');
  });

  test.each(LEAVES)('answered after %s is dropped', async (_case, leave) => {
    const answer = hold(mockRecord, { completed: true });
    await subscribe();
    await expectDropped(leave, answer);
  });

  test.each(LEAVES)('that is not completed, answered after %s, says nothing', async (_case, leave) => {
    const answer = hold(mockRecord, { completed: false });
    await subscribe();
    await expectDropped(leave, answer);
  });
});
