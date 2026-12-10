// Onboarding paywall (Row 7b) on the purchases wrapper. EXECUTES the screen;
// src/lib/purchases/revenuecat.ts is mocked, so no SDK and no store call.
// Covers loading, error with Try again, cancelled, purchased, not configured,
// trial eligible and not, restore (idle, loading, with and without a
// subscription, failed, cancelled), the Terms and Privacy links, and the arrival message for each paywall reason.
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';

import PaywallScreen from '@/app/onboarding/paywall';
import { showToast } from '@/components/display/toastStore';
import en from '@/lib/i18n/locales/en.json';
import { LEGAL_URLS } from '@/lib/legal';
import { WINBACK_REASON } from '@/lib/nav';
import { setQueueAccount } from '@/lib/offline/queue';
import { getEntitlementState, getOfferings, purchasePackage, restorePurchases } from '@/lib/purchases/revenuecat';
import type { Offering, PurchaseResult, RestoreResult } from '@/lib/purchases/types';
import { useOnboardingStore } from '@/lib/stores/onboarding';
import { act, allText, buttonWithTitle, findAll, renderScreen, screenTitle } from './helpers';

jest.spyOn(WebBrowser, 'openBrowserAsync').mockResolvedValue({ type: WebBrowser.WebBrowserResultType.DISMISS });

let mockBilling = true;
let mockDevBuild = true;
jest.mock('@/lib/billing/purchases', () => ({
  isBillingEnabled: () => mockBilling,
  TRIAL_DAYS: 7,
}));
jest.mock('@/lib/env', () => ({ ...jest.requireActual('@/lib/env'), isDevBuild: () => mockDevBuild }));
jest.mock('@/lib/purchases/revenuecat', () => ({
  getOfferings: jest.fn(),
  purchasePackage: jest.fn(),
  restorePurchases: jest.fn(),
  getEntitlementState: jest.fn(),
  isEntitledState: jest.requireActual('@/lib/purchases/revenuecat').isEntitledState,
}));
jest.mock('@/components/display/toastStore', () => ({ showToast: jest.fn() }));
// A host stand-in the test can find (the real Skeleton needs reanimated's useReducedMotion).
jest.mock('@/components/display/LoadingSkeleton', () => ({
  SkeletonList: () => jest.requireActual('react').createElement('View', { testID: 'skeleton' }),
}));

const mockPost = jest.fn();
jest.mock('@/lib/api', () => ({
  sleep: () => Promise.resolve(),
  api: {
    onboarding: { post: (...args: unknown[]) => mockPost(...args) },
    subscription: {
      get: () => Promise.resolve({ status: 'active', is_active: true, platform: 'ios', plan_interval: 'month', expires_at: null }),
    },
  },
  ApiError: class ApiError extends Error {},
}));

const p = en.onboarding.paywall;
const trialLine = p.trialLine.replace('{{days}}', '7');
const monthlyLabel = p.packageLabel.replace('{{period}}', 'Monthly').replace('{{price}}', '$9.99');

const offering = (trialEligible: boolean): Offering => ({
  identifier: 'default',
  packages: [
    { identifier: '$rc_monthly', productId: 'lume_pro_monthly', priceString: '$9.99', periodLabel: 'Monthly', trialEligible },
    { identifier: '$rc_annual', productId: 'lume_pro_annual', priceString: '$59.99', periodLabel: 'Yearly', trialEligible },
  ],
});

const flush = () => act(async () => new Promise((r) => setImmediate(r)));

async function render() {
  const tree = renderScreen(<PaywallScreen />);
  await flush();
  return tree;
}

// A Button by title, an accessibility-labelled control, or the pressable that
// holds the text (the Restore and legal links).
const pressable = (tree: ReturnType<typeof renderScreen>, title: string) =>
  buttonWithTitle(tree, title) ??
  findAll(tree, (q) => typeof q.onPress === 'function').find(
    (n) => n.props.accessibilityLabel === title || n.findAll((c) => c.props.children === title).length > 0,
  );

async function press(tree: ReturnType<typeof renderScreen>, title: string) {
  const target = pressable(tree, title);
  await act(async () => {
    (target!.props.onPress as () => void)();
    await new Promise((r) => setImmediate(r));
  });
}

beforeEach(() => {
  mockBilling = true;
  mockDevBuild = true;
  jest.mocked(getOfferings).mockReset().mockResolvedValue([offering(false)]);
  jest.mocked(purchasePackage).mockReset().mockResolvedValue({ kind: 'purchased' });
  jest.mocked(restorePurchases).mockReset().mockResolvedValue({ kind: 'ok', state: 'none' });
  jest.mocked(getEntitlementState).mockReset().mockResolvedValue('active');
  jest.mocked(showToast).mockClear();
  mockPost.mockReset().mockResolvedValue({ completed: true });
  useOnboardingStore.getState().reset();
  useOnboardingStore.getState().setMeasurements({ age: 30, sex: 'male', height_cm: 180, weight_kg: 80 });
  useOnboardingStore.getState().setActivity('moderate');
  useOnboardingStore.getState().setGoal('lose');
});

test('loading shows placeholder rows and no purchase button', async () => {
  jest.mocked(getOfferings).mockReturnValue(new Promise(() => {}));
  const tree = await render();
  expect(screenTitle(tree)).toBe(p.title);
  expect(findAll(tree, (q) => q.testID === 'skeleton')).toHaveLength(1);
  expect(buttonWithTitle(tree, p.subscribe)).toBeUndefined();
});

test('no plans shows the plans unavailable notice, and Try again loads them', async () => {
  jest.mocked(getOfferings).mockResolvedValueOnce([]);
  const tree = await render();
  expect(allText(tree)).toContain(p.plansUnavailable);
  expect(buttonWithTitle(tree, p.subscribe)).toBeUndefined();

  await press(tree, en.common.tryAgain);
  expect(getOfferings).toHaveBeenCalledTimes(2);
  expect(allText(tree)).not.toContain(p.plansUnavailable);
  expect(allText(tree)).toContain(monthlyLabel);
});

/** A read the test answers later, with the resolver it can call. */
function heldRead() {
  let answer!: (offerings: Offering[]) => void;
  jest.mocked(getOfferings).mockReturnValueOnce(new Promise((r) => (answer = r)));
  return (offerings: Offering[]) => act(async () => answer(offerings));
}

test('a Try again answer that lands after the screen closes is never read', async () => {
  jest.mocked(getOfferings).mockResolvedValueOnce([]);
  const tree = await render();
  const answer = heldRead();
  await press(tree, en.common.tryAgain);
  act(() => tree.unmount());

  const packagesRead = jest.fn(() => offering(false).packages);
  await answer([{ identifier: 'default', get packages() { return packagesRead(); } }]);
  expect(packagesRead).not.toHaveBeenCalled();
});

test('two quick Try again taps: an earlier answer landing last does not replace the later one', async () => {
  jest.mocked(getOfferings).mockResolvedValueOnce([]);
  const tree = await render();
  const answerFirst = heldRead();
  const answerSecond = heldRead();
  const onPress = pressable(tree, en.common.tryAgain)!.props.onPress as () => void;
  act(() => {
    onPress();
    onPress();
  });

  await answerSecond([offering(false)]);
  await answerFirst([]);
  expect(allText(tree)).toContain(monthlyLabel);
  expect(allText(tree)).not.toContain(p.plansUnavailable);
});

test('each package shows the store price and period', async () => {
  const tree = await render();
  expect(allText(tree)).toContain(monthlyLabel);
  expect(allText(tree)).toContain(p.packageLabel.replace('{{period}}', 'Yearly').replace('{{price}}', '$59.99'));
});

test('trial eligible: the trial line shows and the button starts the trial', async () => {
  jest.mocked(getOfferings).mockResolvedValue([offering(true)]);
  const tree = await render();
  expect(allText(tree)).toContain(trialLine);
  expect(buttonWithTitle(tree, p.startTrial)).toBeDefined();
});

test('not trial eligible: no trial line and the button says Subscribe', async () => {
  const tree = await render();
  expect(allText(tree)).not.toContain(trialLine);
  expect(buttonWithTitle(tree, p.startTrial)).toBeUndefined();
  expect(buttonWithTitle(tree, p.subscribe)).toBeDefined();
});

test('a cancelled purchase stays on the screen with no message and saves nothing', async () => {
  jest.mocked(purchasePackage).mockResolvedValue({ kind: 'cancelled' });
  const tree = await render();
  await press(tree, p.subscribe);

  expect(purchasePackage).toHaveBeenCalledWith(offering(false).packages[0]);
  expect(showToast).not.toHaveBeenCalled();
  expect(mockPost).not.toHaveBeenCalled();
  expect(screenTitle(tree)).toBe(p.title);
  expect(buttonWithTitle(tree, p.subscribe)!.props.loading).toBe(false);
});

test('a failed purchase shows the store error and saves nothing', async () => {
  jest.mocked(purchasePackage).mockResolvedValue({ kind: 'error', code: '2' });
  const tree = await render();
  await press(tree, p.subscribe);

  expect(showToast).toHaveBeenCalledWith({ message: p.storeError, tone: 'info' });
  expect(mockPost).not.toHaveBeenCalled();
});

test('a purchase of the selected package refreshes the entitlement, saves and moves on', async () => {
  const tree = await render();
  await press(tree, p.packageLabel.replace('{{period}}', 'Yearly').replace('{{price}}', '$59.99'));
  await press(tree, p.subscribe);

  expect(purchasePackage).toHaveBeenCalledWith(offering(false).packages[1]);
  expect(getEntitlementState).toHaveBeenCalled();
  expect(showToast).toHaveBeenCalledWith({ message: en.subscription.welcomePro, tone: 'success' });
  expect(mockPost).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith('/onboarding/done');
});

test('not configured in a release build shows plans unavailable and no purchase', async () => {
  mockBilling = false;
  mockDevBuild = false;
  const tree = await render();

  expect(allText(tree)).toContain(p.plansUnavailable);
  expect(getOfferings).not.toHaveBeenCalled();
  expect(buttonWithTitle(tree, p.subscribe)).toBeUndefined();
  expect(buttonWithTitle(tree, en.onboarding.measurements.continue)).toBeUndefined();
});

const restoreControl = (tree: ReturnType<typeof renderScreen>, title: string) =>
  findAll(tree, (q) => typeof q.onPress === 'function').find(
    (n) => n.props.accessibilityRole === 'button' && n.findAll((c) => c.props.children === title).length > 0,
  );

test('restore is idle until pressed', async () => {
  const tree = await render();
  expect(restoreControl(tree, p.restore)!.props.disabled).toBe(false);
  expect(allText(tree)).not.toContain(p.restoring);
  expect(restorePurchases).not.toHaveBeenCalled();
});

test('restore shows loading and cannot be pressed again until it settles', async () => {
  let finish: (r: RestoreResult) => void = () => undefined;
  jest.mocked(restorePurchases).mockReturnValue(new Promise((r) => (finish = r)));
  const tree = await render();
  await press(tree, p.restore);
  expect(restoreControl(tree, p.restoring)!.props.disabled).toBe(true);

  await act(async () => finish({ kind: 'cancelled' }));
  await flush();
  expect(restoreControl(tree, p.restore)!.props.disabled).toBe(false);
});

test('a failed restore shows the store error, not "no subscription", and saves nothing', async () => {
  jest.mocked(restorePurchases).mockResolvedValue({ kind: 'error', code: '10' });
  const tree = await render();
  await press(tree, p.restore);

  expect(jest.mocked(showToast).mock.calls).toEqual([[{ message: en.profile.storeUnreachable, tone: 'error' }]]);
  expect(mockPost).not.toHaveBeenCalled();
  expect(restoreControl(tree, p.restore)!.props.disabled).toBe(false);
});

test('a cancelled restore shows no message and saves nothing', async () => {
  jest.mocked(restorePurchases).mockResolvedValue({ kind: 'cancelled' });
  const tree = await render();
  await press(tree, p.restore);

  expect(showToast).not.toHaveBeenCalled();
  expect(mockPost).not.toHaveBeenCalled();
});

test('restore with a subscription says so, saves and moves on', async () => {
  jest.mocked(restorePurchases).mockResolvedValue({ kind: 'ok', state: 'active' });
  const tree = await render();
  await press(tree, p.restore);

  expect(showToast).toHaveBeenCalledWith({ message: en.profile.subscriptionRestored, tone: 'success' });
  expect(mockPost).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith('/onboarding/done');
});

test('restore with nothing to restore says so and saves nothing', async () => {
  const tree = await render();
  await press(tree, p.restore);

  expect(showToast).toHaveBeenCalledWith({ message: p.noSubscription, tone: 'info' });
  expect(mockPost).not.toHaveBeenCalled();
});

test('Terms and Privacy open the website pages', async () => {
  const tree = await render();
  await press(tree, en.signup.legalTerms);
  await press(tree, en.signup.legalPrivacy);

  expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith(LEGAL_URLS.terms);
  expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith(LEGAL_URLS.privacy);
});

describe('paywall reason', () => {
  const failedPurchaseFrom = async (reason?: string) => {
    jest.spyOn(jest.requireMock<typeof import('expo-router')>('expo-router'), 'useLocalSearchParams').mockReturnValue(reason ? { reason } : {});
    jest.mocked(purchasePackage).mockResolvedValue({ kind: 'error', code: '2' });
    const tree = await render();
    expect(screenTitle(tree)).toBe(p.title);
    const arrival = jest.mocked(showToast).mock.calls.map(([toast]) => toast);
    jest.mocked(showToast).mockClear();
    await press(tree, p.subscribe);
    return arrival;
  };
  const storeErrorOnly = () => expect(jest.mocked(showToast).mock.calls).toEqual([[{ message: p.storeError, tone: 'info' }]]);

  afterEach(() => jest.restoreAllMocks());

  test('the win back reason opens with no message; a failed purchase still says so once', async () => {
    expect(await failedPurchaseFrom(WINBACK_REASON)).toEqual([]);
    storeErrorOnly();
  });

  test('the expired reason opens with its refusal message, as before', async () => {
    expect(await failedPurchaseFrom('expired')).toEqual([{ message: p.refusal.expired, tone: 'error' }]);
    storeErrorOnly();
  });

  test('no reason opens with no message, as before', async () => {
    expect(await failedPurchaseFrom()).toEqual([]);
    storeErrorOnly();
  });
});

describe('round 1326: one purchase or restore at a time, for the account that asked', () => {
  beforeEach(() => jest.mocked(router.push).mockClear());
  afterEach(() => setQueueAccount(null));

  /** Presses twice in one act, before the screen renders again. */
  const pressTwiceInOneFrame = async (tree: ReturnType<typeof renderScreen>, title: string) => {
    const onPress = pressable(tree, title)!.props.onPress as () => void;
    await act(async () => {
      onPress();
      onPress();
    });
    await flush();
  };

  test('two Subscribe taps in the same frame start one purchase', async () => {
    const tree = await render();
    await pressTwiceInOneFrame(tree, p.subscribe);
    expect(purchasePackage).toHaveBeenCalledTimes(1);
    expect(mockPost).toHaveBeenCalledTimes(1);
  });

  test('a second Subscribe tap while the store sheet is still open does nothing', async () => {
    let finish: (r: PurchaseResult) => void = () => undefined;
    jest.mocked(purchasePackage).mockReturnValue(new Promise((r) => (finish = r)));
    const tree = await render();
    const onPress = pressable(tree, p.subscribe)!.props.onPress as () => void;
    await act(async () => onPress());
    await act(async () => onPress());
    expect(purchasePackage).toHaveBeenCalledTimes(1);
    await act(async () => finish({ kind: 'cancelled' }));
    await flush();
  });

  test('a purchase answered after the account changed shows nothing, saves nothing and stays put', async () => {
    let finish: (r: PurchaseResult) => void = () => undefined;
    jest.mocked(purchasePackage).mockReturnValue(new Promise((r) => (finish = r)));
    const tree = await render();
    await press(tree, p.subscribe);
    await act(async () => {
      await setQueueAccount('user_other');
      finish({ kind: 'purchased' });
    });
    await flush();
    expect(showToast).not.toHaveBeenCalled();
    expect(mockPost).not.toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalledWith('/onboarding/done');
    expect(buttonWithTitle(tree, p.subscribe)!.props.loading).toBe(false);
  });

  test('two Restore taps in the same frame start one restore', async () => {
    const tree = await render();
    await pressTwiceInOneFrame(tree, p.restore);
    expect(restorePurchases).toHaveBeenCalledTimes(1);
  });

  test('a restore answered after the account changed shows nothing and saves nothing', async () => {
    let finish: (r: RestoreResult) => void = () => undefined;
    jest.mocked(restorePurchases).mockReturnValue(new Promise((r) => (finish = r)));
    const tree = await render();
    await press(tree, p.restore);
    await act(async () => {
      await setQueueAccount('user_other');
      finish({ kind: 'ok', state: 'active' });
    });
    await flush();
    expect(showToast).not.toHaveBeenCalled();
    expect(mockPost).not.toHaveBeenCalled();
  });
});
