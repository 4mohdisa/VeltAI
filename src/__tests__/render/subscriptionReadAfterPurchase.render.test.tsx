// PHASE4_ROWS.md row 31: Subscription (src/app/profile/subscription.tsx). The server's record
// decides what the screen shows when it has one, but a restore or a purchase made here read
// only the store again. A plan the server had as expired stayed on screen as Expired, with
// Resubscribe, under a "Subscription restored" toast. Both now read the server's record too.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import SubscriptionScreen from '@/app/profile/subscription';
import { showToast } from '@/components/display/toastStore';
import {
  __setPurchasesModule,
  __setPurchasesUIModule,
  PRO_ENTITLEMENT,
  type CustomerInfo,
  type PurchasesModule,
} from '@/lib/billing/purchases';
import en from '@/lib/i18n/locales/en.json';
import { useSettingsStore } from '@/lib/settings/store';
import { act, allText, buttonWithTitle, renderScreen, unmountAll } from './helpers';

jest.mock('@/components/display/toastStore', () => ({ showToast: jest.fn() }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const NOT_ENTITLED: CustomerInfo = { entitlements: { active: {} } };
const ENTITLED = { entitlements: { active: { [PRO_ENTITLEMENT]: {} } } } as CustomerInfo;
const fakeStore = (over: Partial<PurchasesModule>): PurchasesModule => ({
  configure: () => {},
  logIn: async () => ({ customerInfo: NOT_ENTITLED }),
  logOut: async () => NOT_ENTITLED,
  getCustomerInfo: async () => NOT_ENTITLED,
  restorePurchases: async () => NOT_ENTITLED,
  addCustomerInfoUpdateListener: () => {},
  ...over,
});

const record = (status: string, isActive: boolean) => ({ status, is_active: isActive, platform: 'ios', plan_interval: 'year', expires_at: null });

/** The server's subscription record, as each read of it finds it; `reads` counts them. */
function serverHolds(first: ReturnType<typeof record>) {
  const server = { record: first, reads: 0 };
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn((url: string) => {
    const isSubscription = url.includes('/api/subscription');
    if (isSubscription) server.reads += 1;
    return Promise.resolve({
      ok: true,
      status: 200,
      json: async () => ({ data: isSubscription ? server.record : {}, error: null }),
    });
  });
  return server;
}

const settle = () =>
  act(async () => {
    await new Promise((r) => setImmediate(r));
  });

async function open() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <SubscriptionScreen />
    </SafeAreaProvider>,
  );
  await settle();
  return tree;
}

async function press(tree: Awaited<ReturnType<typeof open>>, title: string) {
  await act(async () => {
    (buttonWithTitle(tree, title)!.props.onPress as () => void)();
  });
  await settle();
}

beforeEach(() => {
  useSettingsStore.getState().reset();
  jest.mocked(showToast).mockClear();
});

afterEach(() => {
  unmountAll();
  __setPurchasesModule(null);
  __setPurchasesUIModule(null);
});

test('a restore that finds the plan reads the server record again, so an expired plan shows Active', async () => {
  __setPurchasesModule(fakeStore({ restorePurchases: async () => ENTITLED }));
  const server = serverHolds(record('expired', false));
  const tree = await open();
  expect(allText(tree)).toContain(en.subscription.expired.body);

  server.record = record('active', true);
  const readsBefore = server.reads;
  await press(tree, en.profile.restorePurchases);

  expect(showToast).toHaveBeenCalledWith({ message: en.profile.subscriptionRestored, tone: 'success' });
  expect(server.reads).toBe(readsBefore + 1);
  expect(allText(tree)).toContain(en.subscription.activeBody);
  expect(allText(tree)).not.toContain(en.subscription.expired.body);
  expect(buttonWithTitle(tree, en.subscription.expired.resubscribe)).toBeUndefined();
});

test('a purchase from See plans reads the server record again, so the new plan shows Active', async () => {
  __setPurchasesModule(fakeStore({}));
  __setPurchasesUIModule({ presentPaywall: async () => 'PURCHASED' });
  const server = serverHolds(record('none', false));
  const tree = await open();
  expect(allText(tree)).toContain(en.subscription.inactiveBody);

  server.record = record('active', true);
  const readsBefore = server.reads;
  await press(tree, en.subscription.seePlans);

  expect(showToast).toHaveBeenCalledWith({ message: en.subscription.welcomePro, tone: 'success' });
  expect(server.reads).toBe(readsBefore + 1);
  expect(allText(tree)).toContain(en.subscription.activeBody);
  expect(buttonWithTitle(tree, en.subscription.seePlans)).toBeUndefined();
});
