// Subscription screen (PHASE2_ROWS.md row 15).
//
// useEntitlement() reads only the on-device RevenueCat SDK cache, which can
// disagree with a refund or chargeback the webhook already recorded
// server-side. This pins the cross-check: when GET /api/subscription has an
// opinion, the screen shows THAT, not just RevenueCat's; when the server
// errs, the screen falls back to RevenueCat's own read without crashing and
// without showing a fabricated state. Manage subscription shows a busy button
// while the Apple page opens and reports a failure instead of swallowing it;
// Restore Purchases is busy while the store restore runs. Manage subscription
// is an Apple page, so it shows on iOS only. An expired plan (Row 8) says
// what ended and what the user keeps; Apple's page cannot restart it, so
// Manage subscription is hidden. An expired plan shows one Resubscribe, which
// opens the app's paywall; a cancelled plan still running opens win back.
// Until the store or the server answers, the screen claims and offers nothing.
// A failed read of the server's record shows a notice with Try again (soak round 12).
import { Linking, Platform } from 'react-native';
import { router } from 'expo-router';
import { showToast } from '@/components/display/toastStore';
import { APPLE_SUBSCRIPTIONS_URL } from '@/lib/billing/subscriptionLinks';
import {
  __setPurchasesModule,
  __setPurchasesUIModule,
  setDevEntitled,
  type CustomerInfo,
  type PurchasesModule,
} from '@/lib/billing/purchases';
import en from '@/lib/i18n/locales/en.json';
import { paywallHref } from '@/lib/nav';
import { oneRestoreAtATime } from '@/lib/billing/restoreGuard';
import { handleUpgradeRequired } from '@/lib/billing/upgradePrompt';
import { ApiError } from '@/lib/api';
import { queueSession, setQueueAccount } from '@/lib/offline/queue';
import { useSettingsStore } from '@/lib/settings/store';
import SubscriptionScreen from '@/app/profile/subscription';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';
import { act, allText, buttonWithTitle, findAll, renderScreen, screenTitle } from './helpers';

jest.mock('@/components/display/toastStore', () => ({ showToast: jest.fn() }));
jest.mock('@/lib/purchases/revenuecat', () => {
  throw new Error('Subscription must not load the purchases wrapper');
});

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const json = (data: unknown) => Promise.resolve({ ok: true, status: 200, json: async () => ({ data, error: null }) });
const ACTIVE = { status: 'active', is_active: true, platform: 'ios', plan_interval: 'year', expires_at: null };

const NOT_ENTITLED: CustomerInfo = { entitlements: { active: {} } };
const fakeStore = (over: Partial<PurchasesModule>): PurchasesModule => ({
  configure: () => {},
  logIn: async () => ({ customerInfo: NOT_ENTITLED }),
  logOut: async () => NOT_ENTITLED,
  getCustomerInfo: async () => NOT_ENTITLED,
  restorePurchases: async () => NOT_ENTITLED,
  addCustomerInfoUpdateListener: () => {},
  ...over,
});

const settle = async () => {
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
};

const render = () =>
  renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <SubscriptionScreen />
    </SafeAreaProvider>,
  );

// No RevenueCat key in tests, so the billing seam warns once that it runs in
// billing-disabled dev mode, and a failed server read warns in dev. Swallow only
// those, and fail on any other warning.
let warn: jest.SpyInstance;

beforeEach(() => {
  useSettingsStore.getState().reset();
  jest.mocked(showToast).mockClear();
  warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  for (const [message] of warn.mock.calls) expect(message).toMatch(/^(RevenueCat unavailable|\[data\] API unreachable)/);
  jest.restoreAllMocks();
});

test("shows the server's entitlement, correcting what RevenueCat alone would say", async () => {
  // RevenueCat's own (dev-mode) read says NOT entitled.
  setDevEntitled(false);
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn((url: string) =>
    url.includes('/api/subscription')
      ? json(ACTIVE)
      : json({}),
  );

  const tree = render();
  await settle();

  const text = allText(tree);
  expect(text).toContain('Active');
  expect(text).not.toContain('Not subscribed');
});

test('falls back to RevenueCat without crashing or fabricating a state when the server errs', async () => {
  setDevEntitled(true);
  // 403, not 500: a permanent error isn't retried (isTransient), so the
  // fallback is observable within this test without waiting out a real
  // backoff delay.
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn((url: string) =>
    url.includes('/api/subscription')
      ? Promise.resolve({ ok: false, status: 403, json: async () => ({ data: null, error: 'boom' }) })
      : json({}),
  );

  const tree = render();
  await settle();

  const text = allText(tree);
  expect(text).toContain('Active'); // RevenueCat's own read, unchanged
  expect(text).not.toContain('Not subscribed');
});

describe('Manage subscription', () => {
  const renderEntitled = async () => {
    setDevEntitled(true);
    (globalThis as unknown as { fetch: unknown }).fetch = jest.fn((url: string) =>
      url.includes('/api/subscription') ? json(ACTIVE) : json({}),
    );
    const tree = render();
    await settle();
    return tree;
  };
  const press = (tree: Awaited<ReturnType<typeof renderEntitled>>, title = 'Manage subscription') =>
    act(async () => {
      (buttonWithTitle(tree, title)!.props.onPress as () => void)();
    });
  /** Presses twice in one act, before the screen renders again. */
  const pressTwiceInOneFrame = (tree: Awaited<ReturnType<typeof renderEntitled>>, title: string) =>
    act(async () => {
      const onPress = buttonWithTitle(tree, title)!.props.onPress as () => void;
      onPress();
      onPress();
    });

  test('the button is busy while the Apple page opens, then idle again', async () => {
    let finish!: () => void;
    jest.spyOn(Linking, 'openURL').mockReturnValue(
      new Promise<void>((r) => {
        finish = r;
      }),
    );
    const tree = await renderEntitled();
    expect(buttonWithTitle(tree, 'Manage subscription')!.props.loading).toBe(false);

    await press(tree);
    expect(buttonWithTitle(tree, 'Manage subscription')!.props.loading).toBe(true);

    await act(async () => finish());
    expect(buttonWithTitle(tree, 'Manage subscription')!.props.loading).toBe(false);
  });

  test('a failure to open the page shows the error toast', async () => {
    jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('cannot open'));
    const tree = await renderEntitled();
    await press(tree);
    expect(showToast).toHaveBeenCalledWith({ message: en.profile.manageSubscriptionFailed, tone: 'error' });
    expect(buttonWithTitle(tree, 'Manage subscription')!.props.loading).toBe(false);
  });

  test.each([
    ['ios', true],
    ['android', false],
  ] as const)('on %s an entitled user sees Manage subscription: %s', async (os, shown) => {
    jest.replaceProperty(Platform, 'OS', os);
    const tree = await renderEntitled();
    expect(buttonWithTitle(tree, 'Manage subscription') !== undefined).toBe(shown);
    expect(buttonWithTitle(tree, 'Restore Purchases')).toBeDefined();
  });

  test('a successful open shows no error', async () => {
    jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    const tree = await renderEntitled();
    await press(tree);
    expect(Linking.openURL).toHaveBeenCalledWith(APPLE_SUBSCRIPTIONS_URL);
    expect(showToast).not.toHaveBeenCalled();
  });

  test('Restore Purchases is busy while the store restore runs, then idle again', async () => {
    let finish!: () => void;
    const store = fakeStore({
      restorePurchases: () =>
        new Promise((r) => {
          finish = () => r(NOT_ENTITLED);
        }),
    });
    __setPurchasesModule(store);
    try {
      const tree = await renderEntitled();
      expect(buttonWithTitle(tree, 'Restore Purchases')!.props.loading).toBe(false);

      await press(tree, 'Restore Purchases');
      expect(buttonWithTitle(tree, 'Restore Purchases')!.props.loading).toBe(true);

      await act(async () => finish());
      expect(buttonWithTitle(tree, 'Restore Purchases')!.props.loading).toBe(false);
    } finally {
      __setPurchasesModule(null);
    }
  });

  test('round 1323: two Manage taps in the same frame open the page once', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    open.mockClear();
    const tree = await renderEntitled();
    await pressTwiceInOneFrame(tree, 'Manage subscription');
    expect(open).toHaveBeenCalledTimes(1);
  });

  describe('round 1323: Restore Purchases', () => {
    const restorePurchases = jest.fn(async (): Promise<CustomerInfo> => NOT_ENTITLED);
    beforeEach(() => {
      restorePurchases.mockClear();
      __setPurchasesModule(fakeStore({ restorePurchases }));
    });
    afterEach(async () => {
      __setPurchasesModule(null);
      await setQueueAccount(null);
    });

    test('two taps in the same frame start one restore', async () => {
      const tree = await renderEntitled();
      await pressTwiceInOneFrame(tree, 'Restore Purchases');
      await settle();
      expect(restorePurchases).toHaveBeenCalledTimes(1);
      expect(showToast).toHaveBeenCalledTimes(1);
    });

    test('a restore answered after the account changed shows nothing', async () => {
      let finish!: () => void;
      restorePurchases.mockImplementationOnce(() => new Promise((r) => (finish = () => r(NOT_ENTITLED))));
      const tree = await renderEntitled();
      await press(tree, 'Restore Purchases');
      await act(async () => {
        await setQueueAccount('user_other');
        finish();
      });
      await settle();
      expect(showToast).not.toHaveBeenCalled();
      expect(buttonWithTitle(tree, 'Restore Purchases')!.props.loading).toBe(false);
    });

    test('round 1324: a restore still running from Profile refuses this one', async () => {
      let finish: () => void = () => undefined;
      const held = oneRestoreAtATime(queueSession(), () => new Promise<void>((r) => (finish = r)));
      const tree = await renderEntitled();
      await press(tree, 'Restore Purchases');
      expect(restorePurchases).not.toHaveBeenCalled();
      finish();
      await held;
    });

    test('a store failure still shows the store error, and nothing restored still says so', async () => {
      const tree = await renderEntitled();
      restorePurchases.mockRejectedValueOnce(new Error('store down'));
      await press(tree, 'Restore Purchases');
      await settle();
      expect(showToast).toHaveBeenLastCalledWith({ message: en.profile.storeUnreachable, tone: 'error' });
      await press(tree, 'Restore Purchases');
      await settle();
      expect(showToast).toHaveBeenLastCalledWith({ message: en.profile.noPurchasesToRestore, tone: 'info' });
    });
  });
});

describe('While the store is still answering', () => {
  const renderChecking = async (server: () => Promise<unknown>) => {
    __setPurchasesModule(fakeStore({ getCustomerInfo: () => new Promise(() => {}) }));
    (globalThis as unknown as { fetch: unknown }).fetch = jest.fn((url: string) =>
      url.includes('/api/subscription') ? server() : json({}),
    );
    const tree = render();
    await settle();
    return tree;
  };
  afterEach(() => __setPurchasesModule(null));

  test('with no server record it shows Checking and offers neither plans nor Manage', async () => {
    const tree = await renderChecking(() => json({ ...ACTIVE, status: 'none', is_active: false }));
    expect(allText(tree)).toContain(en.subscription.checking);
    expect(allText(tree)).not.toContain(en.subscription.inactiveBody);
    expect(buttonWithTitle(tree, en.subscription.seePlans)).toBeUndefined();
    expect(buttonWithTitle(tree, en.subscription.manage)).toBeUndefined();
    expect(buttonWithTitle(tree, en.profile.restorePurchases)).toBeDefined();
  });

  test("the server's record shows without waiting for the store", async () => {
    const tree = await renderChecking(() => json(ACTIVE));
    expect(allText(tree)).not.toContain(en.subscription.checking);
    expect(allText(tree)).toContain(en.subscription.activeBody);
    expect(buttonWithTitle(tree, en.subscription.manage)).toBeDefined();
  });
});

describe('Expired plan', () => {
  const buttonsWithTitle = (tree: ReturnType<typeof render>, title: string) =>
    tree.root.findAll((n) => n.props.title === title && typeof n.props.onPress === 'function');
  const renderStatus = async (status: string, isActive: boolean) => {
    setDevEntitled(false);
    (globalThis as unknown as { fetch: unknown }).fetch = jest.fn((url: string) =>
      url.includes('/api/subscription') ? json({ ...ACTIVE, status, is_active: isActive }) : json({}),
    );
    const tree = render();
    await settle();
    return tree;
  };

  test('says the plan ended and the data stays, and Resubscribe opens the paywall with no refusal message', async () => {
    const tree = await renderStatus('expired', false);
    expect(allText(tree)).toContain(en.subscription.expired.body);
    expect(buttonWithTitle(tree, en.subscription.manage)).toBeUndefined();
    expect(buttonWithTitle(tree, en.subscription.seePlans)).toBeUndefined();

    await act(async () => {
      (buttonWithTitle(tree, en.subscription.expired.resubscribe)!.props.onPress as () => void)();
    });
    expect(router.push).toHaveBeenCalledWith(paywallHref());
  });

  test.each([
    ['expired', false, paywallHref()],
    ['cancelled', false, paywallHref()],
    ['cancelled', true, '/profile/winback'],
    ['active', true, null],
    ['trialing', true, null],
    ['past_due', true, null],
    ['none', false, null],
  ] as const)('a %s plan (active: %s) routes Resubscribe to %s', async (status, isActive, href) => {
    const tree = await renderStatus(status, isActive);
    expect(screenTitle(tree)).toBe(en.settings.subscription);
    const links = buttonsWithTitle(tree, en.subscription.expired.resubscribe);
    expect(links).toHaveLength(href ? 1 : 0);
    if (!href) return;
    await act(async () => {
      (links[0].props.onPress as () => void)();
    });
    expect(router.push).toHaveBeenCalledWith(href);
  });

  test('two taps on Resubscribe in the same frame open the paywall once', async () => {
    const tree = await renderStatus('expired', false);
    jest.mocked(router.push).mockClear();
    const resubscribe = buttonWithTitle(tree, en.subscription.expired.resubscribe)!.props.onPress as () => void;
    await act(async () => {
      resubscribe();
      resubscribe();
    });
    expect(router.push).toHaveBeenCalledTimes(1);
    expect(router.push).toHaveBeenCalledWith(paywallHref());
  });

  test('a cancelled plan past its period end shows the expired state and one action', async () => {
    const tree = await renderStatus('cancelled', false);
    expect(allText(tree)).toContain(en.subscription.expired.badge);
    expect(allText(tree)).toContain(en.subscription.expired.body);
    expect(buttonWithTitle(tree, en.subscription.seePlans)).toBeUndefined();
    expect(buttonWithTitle(tree, en.subscription.manage)).toBeUndefined();
  });

  test.each(['active', 'trialing'])('a %s plan keeps Manage subscription and shows no expired state', async (status) => {
    const tree = await renderStatus(status, true);
    expect(allText(tree)).toContain(en.subscription.activeBody);
    expect(allText(tree)).not.toContain(en.subscription.expired.body);
    expect(buttonWithTitle(tree, en.subscription.expired.resubscribe)).toBeUndefined();
    expect(buttonWithTitle(tree, en.subscription.manage)).toBeDefined();
  });
});

describe('round 1325: See plans', () => {
  const presentPaywall = jest.fn<Promise<string>, []>();
  /** Opens the paywall and keeps it open until `close` is called with its result. */
  const paywallOpen = () => {
    let close: (result: string) => void = () => undefined;
    presentPaywall.mockImplementationOnce(() => new Promise((r) => (close = r)));
    return (result: string) => close(result);
  };
  const renderNotEntitled = async () => {
    __setPurchasesModule(fakeStore({}));
    (globalThis as unknown as { fetch: unknown }).fetch = jest.fn((url: string) =>
      url.includes('/api/subscription') ? json({ ...ACTIVE, status: 'none', is_active: false }) : json({}),
    );
    const tree = render();
    await settle();
    return tree;
  };
  const seePlans = (tree: Awaited<ReturnType<typeof renderNotEntitled>>) =>
    buttonWithTitle(tree, en.subscription.seePlans)!.props.onPress as () => void;

  beforeEach(() => {
    presentPaywall.mockReset().mockResolvedValue('CANCELLED');
    __setPurchasesUIModule({ presentPaywall });
    jest.mocked(router.push).mockClear();
    jest.mocked(router.replace).mockClear();
  });
  afterEach(async () => {
    __setPurchasesUIModule(null);
    __setPurchasesModule(null);
    await setQueueAccount(null);
  });

  test('two taps in the same frame open the paywall once', async () => {
    const tree = await renderNotEntitled();
    const press = seePlans(tree);
    await act(async () => {
      press();
      press();
    });
    await settle();
    expect(presentPaywall).toHaveBeenCalledTimes(1);
  });

  test('a second tap while the paywall is still open does nothing', async () => {
    const close = paywallOpen();
    const tree = await renderNotEntitled();
    await act(async () => seePlans(tree)());
    await act(async () => seePlans(tree)());
    expect(presentPaywall).toHaveBeenCalledTimes(1);
    await act(async () => close('CANCELLED'));
  });

  test('a purchase answered after the account changed shows nothing and goes nowhere', async () => {
    const close = paywallOpen();
    const tree = await renderNotEntitled();
    await act(async () => seePlans(tree)());
    await act(async () => {
      await setQueueAccount('user_other');
      close('PURCHASED');
    });
    await settle();
    expect(showToast).not.toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
  });

  describe('round 1328: See plans and a 402 paywall never present together', () => {
    const refusal = () => new ApiError(402, 'This feature is part of Lume Pro.', { upgradeRequired: true, reason: 'expired' });

    test('See plans, then a 402 refusal, presents the paywall once', async () => {
      const close = paywallOpen();
      const tree = await renderNotEntitled();
      await act(async () => seePlans(tree)());
      await act(async () => {
        await handleUpgradeRequired(refusal());
      });
      expect(presentPaywall).toHaveBeenCalledTimes(1);
      await act(async () => close('CANCELLED'));
    });

    test('a 402 refusal, then See plans, presents the paywall once', async () => {
      const close = paywallOpen();
      const tree = await renderNotEntitled();
      let refused: Promise<boolean> = Promise.resolve(true);
      await act(async () => {
        refused = handleUpgradeRequired(refusal());
      });
      await act(async () => seePlans(tree)());
      expect(presentPaywall).toHaveBeenCalledTimes(1);
      await act(async () => {
        close('CANCELLED');
        await refused;
      });
    });
  });

  test('a purchase answered for the same account still welcomes the user', async () => {
    presentPaywall.mockResolvedValueOnce('PURCHASED');
    const tree = await renderNotEntitled();
    await act(async () => seePlans(tree)());
    await settle();
    expect(showToast).toHaveBeenCalledWith({ message: en.subscription.welcomePro, tone: 'success' });
  });
});

describe('Soak round 12: subscription', () => {
  const NONE = { ...ACTIVE, status: 'none', is_active: false };
  const refused = () => Promise.resolve({ ok: false, status: 403, json: async () => ({ data: null, error: 'boom' }) });
  let subscriptionReads: number;
  let serverAnswer: () => Promise<unknown>;
  /** Every read of the server's record gets the current answer; a test changes it between reads. */
  const serverAnswers = (answer: () => Promise<unknown>) => {
    subscriptionReads = 0;
    serverAnswer = answer;
    (globalThis as unknown as { fetch: unknown }).fetch = jest.fn((url: string) => {
      if (!url.includes('/api/subscription')) return json({});
      subscriptionReads += 1;
      return serverAnswer();
    });
  };
  const notice = en.subscription.billingProblem.tryAgainFailed;
  const tryAgain = (tree: ReturnType<typeof render>) =>
    findAll(tree, (p) => p.accessibilityLabel === en.common.tryAgain && typeof p.onPress === 'function')[0];

  beforeEach(() => __setPurchasesModule(fakeStore({})));
  afterEach(() => __setPurchasesModule(null));

  test('loading: no failure notice shows while the reads are still open', async () => {
    __setPurchasesModule(fakeStore({ getCustomerInfo: () => new Promise(() => {}) }));
    const open: ((answer: unknown) => void)[] = [];
    serverAnswers(() => new Promise((r) => open.push(r)));
    const tree = render();
    await settle();

    expect(allText(tree)).toContain(en.subscription.checking);
    expect(allText(tree)).not.toContain(notice);
    expect(tryAgain(tree)).toBeUndefined();

    // The reads land, so the API client's request timers do not outlive the suite.
    open.forEach((land) => land(json(NONE)));
    await settle();
  });

  test('error: a failed read of the server record says so, with a 44 pt Try again that reads both again', async () => {
    const getCustomerInfo = jest.fn(async () => NOT_ENTITLED);
    __setPurchasesModule(fakeStore({ getCustomerInfo }));
    // 403, not 500: a permanent error is not retried, so the failure lands at once.
    serverAnswers(refused);
    const tree = render();
    await settle();

    expect(allText(tree)).toContain(notice);
    serverAnswer = () => json(ACTIVE);
    const retry = tryAgain(tree);
    const slop = retry.props.hitSlop as { top: number; bottom: number };
    expect(slop.top + slop.bottom + 18).toBeGreaterThanOrEqual(44);
    const readsBefore = subscriptionReads;
    const storeReadsBefore = getCustomerInfo.mock.calls.length;

    await act(async () => (retry.props.onPress as () => void)());
    await settle();

    expect(subscriptionReads).toBeGreaterThan(readsBefore);
    expect(getCustomerInfo.mock.calls.length).toBeGreaterThan(storeReadsBefore);
    expect(allText(tree)).not.toContain(notice);
    expect(allText(tree)).toContain(en.subscription.activeBody);
  });

  test('error: a later read that fails shows the notice, and the last record the app held stays on screen', async () => {
    serverAnswers(() => json(ACTIVE));
    const first = render();
    await settle();
    expect(allText(first)).toContain(en.subscription.activeBody);
    expect(allText(first)).not.toContain(notice);

    serverAnswer = refused;
    const second = render();
    await settle();

    expect(allText(second)).toContain(notice);
    expect(allText(second)).toContain(en.subscription.activeBody);
  });

  test('empty: no subscription anywhere shows Not subscribed with See plans and no notice', async () => {
    serverAnswers(() => json(NONE));
    const tree = render();
    await settle();

    const text = allText(tree);
    expect(text).toContain(en.subscription.notSubscribed);
    expect(text).toContain(en.subscription.inactiveBody);
    expect(text).not.toContain(notice);
    expect(buttonWithTitle(tree, en.subscription.seePlans)).toBeDefined();
    expect(buttonWithTitle(tree, en.subscription.manage)).toBeUndefined();
  });

  test('data: an active plan shows Active with no notice and no See plans', async () => {
    serverAnswers(() => json(ACTIVE));
    const tree = render();
    await settle();

    const text = allText(tree);
    expect(text).toContain(en.subscription.active);
    expect(text).toContain(en.subscription.activeBody);
    expect(text).not.toContain(notice);
    expect(buttonWithTitle(tree, en.subscription.seePlans)).toBeUndefined();
  });
});
