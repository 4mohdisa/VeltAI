// PHASE4_ROWS.md row 31: the paywall waits on the server for the subscription, the stored
// onboarding record and the onboarding post. An answer that comes after a sign-out, or
// after another account signed in, is stored nowhere and opens nothing. A late
// failure says nothing, and a late 401 does not sign the new account out. Real screen,
// auth runtime, stores and session check; the API is mocked and each answer is held.
import { router } from 'expo-router';

import PaywallScreen from '@/app/onboarding/paywall';
import { showToast } from '@/components/display/toastStore';
import { track } from '@/lib/analytics';
import { resetAllStores } from '@/lib/auth/resetRegistry';
import { ApiError } from '@/lib/api';
import { registerSignOutExecutor } from '@/lib/auth/signOutSeam';
import { useUserStore } from '@/lib/data/userStore';
import en from '@/lib/i18n/locales/en.json';
import { navigate } from '@/lib/nav';
import { __resetForTests, setQueueAccount } from '@/lib/offline/queue';
import { useSettingsStore } from '@/lib/settings/store';
import { getHasCompletedOnboarding } from '@/lib/storage/secureStore';
import { claimOnboardingAnswers, useOnboardingStore } from '@/lib/stores/onboarding';
import { act, buttonWithTitle, renderScreen } from './helpers';

jest.mock('@/lib/billing/purchases', () => ({
  isBillingEnabled: () => true,
  TRIAL_DAYS: 7,
}));
const mockPurchase = jest.fn();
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
  purchasePackage: () => mockPurchase(),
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
    onboarding: { get: () => mockRecord(), post: (payload: unknown) => mockPost(payload) },
    subscription: { get: () => mockSubscription() },
  },
}));

const ACTIVE = { status: 'active', is_active: true, platform: 'ios', plan_interval: 'month', expires_at: null };
const mockSignOut = jest.fn(async () => undefined);
const settle = () => act(async () => new Promise((r) => setImmediate(r)));

/** Hold the request, and return what answers it, or fails it with an error. */
function hold(request: jest.Mock, answer: unknown): () => Promise<void> {
  let respond: () => void = () => undefined;
  request.mockImplementationOnce(
    () => new Promise((resolve, reject) => (respond = () => (answer instanceof Error ? reject(answer) : resolve(answer)))),
  );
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
  expect(mockSignOut).not.toHaveBeenCalled();
}

afterAll(() => registerSignOutExecutor(null));
beforeEach(async () => {
  jest.clearAllMocks();
  registerSignOutExecutor(mockSignOut);
  await resetAllStores();
  await __resetForTests();
  await setQueueAccount('user-a');
  mockPurchase.mockReset().mockResolvedValue({ kind: 'purchased' });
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

describe.each([
  ['the subscription', mockSubscription, answerOnboarding],
  ['the onboarding answers', mockPost, answerOnboarding],
  ['the record of a returning user', mockRecord, () => undefined],
])('a failure of %s', (_request, request, prepare) => {
  test('with a 401 for the signed in account ends the session', async () => {
    prepare();
    const fail = hold(request, new ApiError(401, 'invalid token'));
    await subscribe();
    await fail();
    expect(mockSignOut).toHaveBeenCalledTimes(1);
    expect(showToast).toHaveBeenCalledWith({ message: en.onboarding.sessionExpired, tone: 'info' });
    expect(router.replace).toHaveBeenCalledWith('/onboarding/signup?mode=signin');
  });

  describe.each(LEAVES)('after %s', (_case, leave) => {
    test.each([401, 402, 503])('with a %i does nothing', async (status) => {
      prepare();
      const fail = hold(request, new ApiError(status, 'failed'));
      await subscribe();
      await expectDropped(leave, fail);
    });
  });
});

describe('the onboarding answers on the device', () => {
  const answersOf = (account: string | null) => {
    answerOnboarding();
    if (account) claimOnboardingAnswers(account);
  };

  test('of the signed in account are posted', async () => {
    answersOf('user-a');
    await subscribe();
    expect(mockPost).toHaveBeenCalledWith(expect.objectContaining({ age: 41, weight: 91 }));
    expect(navigate).toHaveBeenCalledWith('/onboarding/done');
  });

  test('given signed out are posted as the account that signed in next', async () => {
    answersOf(null);
    await subscribe();
    expect(mockPost).toHaveBeenCalledWith(expect.objectContaining({ age: 41 }));
    expect(useOnboardingStore.getState().account).toBe('user-a');
  });

  test('of another account are cleared, and nothing is posted', async () => {
    mockRecord.mockResolvedValue({ completed: false });
    answersOf('user-b');
    await subscribe();
    expect(mockPost).not.toHaveBeenCalled();
    expect(useOnboardingStore.getState()).toMatchObject({ age: null, goal: null, completed: false, account: 'user-a' });
    expect(navigate).not.toHaveBeenCalled();
  });

  test('of another account, completed there, do not open the app on this one', async () => {
    mockRecord.mockResolvedValue({ completed: false });
    answersOf('user-b');
    useOnboardingStore.getState().markCompleted();
    await subscribe();
    expect(mockPost).not.toHaveBeenCalled();
    expect(await stored()).toMatchObject({ completed: false, completedFlag: false });
  });

  test('are not posted, or cleared, with nobody signed in', async () => {
    answersOf('user-a');
    await setQueueAccount(null);
    await subscribe();
    expect(mockPost).not.toHaveBeenCalled();
    expect(useOnboardingStore.getState()).toMatchObject({ age: 41, account: 'user-a' });
    expect(router.replace).toHaveBeenCalledWith('/onboarding/signup?mode=signin');
  });

  test.each([
    ['purchase', mockPurchase, { kind: 'purchased' }],
    ['subscription check', mockSubscription, ACTIVE],
  ])('are not posted when another account signs in during the %s', async (_step, request, answer) => {
    mockRecord.mockResolvedValue({ completed: false });
    answersOf('user-a');
    const resume = hold(request, answer);
    await subscribe();
    await act(async () => {
      await resetAllStores({ keepOnboarding: true });
      await setQueueAccount(null);
      await setQueueAccount('user-b');
    });
    await resume();
    expect(mockPost).not.toHaveBeenCalled();
  });
});
