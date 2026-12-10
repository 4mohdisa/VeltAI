// PHASE4_ROWS.md row 31, round 1073: the "Export my data" row on the Profile home
// (src/app/profile/index.tsx) belongs to the account that asked. An export of A answered
// after B signs in opens no share sheet and tells B nothing, and B's own tap exports for B.
// Same shape as privacyExportAccount.render.test.tsx, with exportDoubleTap.render.test.tsx's
// mocks for this screen. The API client is mocked, the queue is real.
import { Share } from 'react-native';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import ProfileScreen from '@/app/profile/index';
import { useToastStore } from '@/components/display/toastStore';
import { oneRestoreAtATime } from '@/lib/billing/restoreGuard';
import en from '@/lib/i18n/locales/en.json';
import { queueSession, setQueueAccount } from '@/lib/offline/queue';
import { act, allText, findAll, renderScreen, unmountAll } from './helpers';

const mockExport = jest.fn();
jest.mock('@/lib/api', () => ({
  api: { profile: { export: (...args: unknown[]) => mockExport(...args) } },
}));
jest.mock('@/lib/data', () => ({
  useUserProfile: () => ({ name: 'Sam' }),
  useGym: () => ({
    data: { streak: { current: 0, longest: 0, totalGymDays: 0, freezesAvailable: 0 } },
    error: null,
    refetch: jest.fn(),
  }),
}));
jest.mock('@/components/domain/StreakCounter', () => ({ StreakCounter: () => null }));
jest.mock('@/lib/auth/appState', () => ({ useAppState: () => ({ dispatch: jest.fn() }) }));
const mockRestore = jest.fn();
jest.mock('@/lib/billing/purchases', () => ({
  hasProEntitlement: () => true,
  isBillingEnabled: () => true,
  restorePurchases: (...args: unknown[]) => mockRestore(...args),
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const settle = () =>
  act(async () => {
    await new Promise((r) => setImmediate(r));
  });

const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: Share.dismissedAction });

beforeEach(async () => {
  await setQueueAccount('user-a');
  mockExport.mockReset();
  mockRestore.mockReset();
  share.mockClear();
  useToastStore.getState().dismiss();
});

afterEach(async () => {
  unmountAll();
  await settle();
  await setQueueAccount(null);
});

async function render() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ProfileScreen />
    </SafeAreaProvider>,
  );
  await settle();
  return tree;
}

type Tree = Awaited<ReturnType<typeof render>>;
const tapExport = async (tree: Tree) => {
  const row = findAll(tree, (p) => p.accessibilityRole === 'button' && p.accessibilityHint === en.settings.exportHint)[0];
  // Not awaited inside: A's request may be held.
  await act(async () => {
    (row.props.onPress as () => void)();
  });
  await settle();
};

test.each(['lands', 'fails'])("A's export that %s after B signs in opens no share sheet and tells B nothing", async (outcome) => {
  let answer: () => void = () => undefined;
  mockExport.mockReturnValueOnce(
    new Promise((resolve, reject) => {
      answer = () => (outcome === 'lands' ? resolve({ profile: 'of A' }) : reject(new Error('offline')));
    }),
  );
  const tree = await render();
  await tapExport(tree);
  expect(mockExport).toHaveBeenCalledTimes(1);

  await act(() => setQueueAccount('user-b'));
  await settle();
  expect(allText(tree)).not.toContain(en.settings.exportPreparing);
  answer();
  await settle();

  expect(share).not.toHaveBeenCalled();
  expect(useToastStore.getState().current).toBeNull();
  expect(allText(tree)).toContain(en.settings.exportTitle);
});

test("B's Export exports for B while A's export is still open", async () => {
  let answerA: () => void = () => undefined;
  mockExport
    .mockResolvedValue({ profile: 'of B' })
    .mockReturnValueOnce(new Promise((resolve) => (answerA = () => resolve({ profile: 'of A' }))));
  const tree = await render();
  await tapExport(tree);

  await act(() => setQueueAccount('user-b'));
  await settle();
  await tapExport(tree);
  expect(mockExport).toHaveBeenCalledTimes(2);
  expect(share).toHaveBeenCalledTimes(1);
  expect(share.mock.calls[0][0].message).toContain('of B');

  answerA();
  await settle();
  expect(share).toHaveBeenCalledTimes(1);
});

test("the same account's export still opens the share sheet", async () => {
  mockExport.mockResolvedValueOnce({ profile: 'of A' });
  const tree = await render();
  await tapExport(tree);
  expect(share).toHaveBeenCalledTimes(1);
});

test.each(['lands', 'fails'])("A's restore that %s after B signs in tells B nothing", async (outcome) => {
  let answer: () => void = () => undefined;
  mockRestore.mockReturnValueOnce(
    new Promise((resolve, reject) => {
      answer = () => (outcome === 'lands' ? resolve({}) : reject(new Error('store down')));
    }),
  );
  const tree = await render();
  const row = findAll(tree, (p) => p.accessibilityRole === 'button' && p.accessibilityLabel === en.profile.restorePurchases)[0];
  await act(async () => {
    (row.props.onPress as () => void)();
  });
  expect(mockRestore).toHaveBeenCalledTimes(1);

  await act(() => setQueueAccount('user-b'));
  answer();
  await settle();

  expect(useToastStore.getState().current).toBeNull();
});

test("the same account's restore still shows its toast", async () => {
  mockRestore.mockResolvedValueOnce({});
  const tree = await render();
  const row = findAll(tree, (p) => p.accessibilityRole === 'button' && p.accessibilityLabel === en.profile.restorePurchases)[0];
  await act(async () => {
    (row.props.onPress as () => void)();
  });
  await settle();

  expect(useToastStore.getState().current?.message).toBe(en.profile.subscriptionRestored);
});

test("A's restore still waiting on StoreKit does not block B's restore", async () => {
  mockRestore.mockReturnValueOnce(new Promise(() => undefined)).mockResolvedValueOnce({});
  const tree = await render();
  // Settings starts again for another account, so the row is looked up again after the switch.
  const row = () => findAll(tree, (p) => p.accessibilityRole === 'button' && p.accessibilityLabel === en.profile.restorePurchases)[0];
  await act(async () => {
    (row().props.onPress as () => void)();
  });

  await act(() => setQueueAccount('user-b'));
  await act(async () => {
    (row().props.onPress as () => void)();
  });
  await settle();

  expect(mockRestore).toHaveBeenCalledTimes(2);
  expect(useToastStore.getState().current?.message).toBe(en.profile.subscriptionRestored);
});

describe('round 1324: one restore at a time, shared with Subscription', () => {
  const restoreRow = (tree: Awaited<ReturnType<typeof render>>) =>
    findAll(tree, (p) => p.accessibilityRole === 'button' && p.accessibilityLabel === en.profile.restorePurchases)[0];

  test('two Restore taps in the same frame start one restore', async () => {
    mockRestore.mockResolvedValue({});
    const tree = await render();
    const press = restoreRow(tree).props.onPress as () => void;
    await act(async () => {
      press();
      press();
    });
    await settle();
    expect(mockRestore).toHaveBeenCalledTimes(1);
  });

  test('a restore still running from Subscription refuses this one', async () => {
    let finish: () => void = () => undefined;
    const held = oneRestoreAtATime(queueSession(), () => new Promise<void>((r) => (finish = r)));
    const tree = await render();
    await act(async () => {
      (restoreRow(tree).props.onPress as () => void)();
    });
    expect(mockRestore).not.toHaveBeenCalled();
    finish();
    await held;
  });
});
