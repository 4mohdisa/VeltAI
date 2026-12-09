// Row 14b Fix 10: Thinking of leaving sends the chosen reason through the
// feedback API (the reason key only, no free text) and links Manage subscription
// to Apple's page. api, the subscription link and analytics are mocked.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import LeavingScreen from '@/app/profile/leaving';
import { showToast } from '@/components/display/toastStore';
import type { FeedbackInput, RetentionSummary } from '@/lib/api';
import { track } from '@/lib/analytics';
import { openManageSubscription } from '@/lib/billing/subscriptionLinks';
import en from '@/lib/i18n/locales/en.json';
import { __resetForTests, closeQueueSession, setQueueAccount } from '@/lib/offline/queue';
import { act, buttonWithTitle, findAll, renderScreen } from './helpers';

const mockFeedbackPost = jest.fn<Promise<unknown>, [FeedbackInput]>();
jest.mock('@/lib/api', () => ({
  api: {
    retention: {
      summary: (): Promise<RetentionSummary> =>
        Promise.resolve({ meals_last_30_days: 3, workouts_last_30_days: 2, current_streak_days: 1 }),
    },
    feedback: { post: (input: FeedbackInput) => mockFeedbackPost(input) },
  },
}));
jest.mock('@/lib/billing/subscriptionLinks', () => ({
  isManageSubscriptionAvailable: () => true,
  openManageSubscription: jest.fn(),
}));
jest.mock('@/lib/analytics', () => ({ track: jest.fn() }));
jest.mock('@/components/display/toastStore', () => ({
  ...jest.requireActual('@/components/display/toastStore'),
  showToast: jest.fn(),
}));
jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const L = en.subscription.leaving;

const settle = () =>
  act(async () => {
    await new Promise((r) => setImmediate(r));
  });

async function render() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <LeavingScreen />
    </SafeAreaProvider>,
  );
  await settle();
  return tree;
}

type Tree = Awaited<ReturnType<typeof render>>;

const send = (tree: Tree) => buttonWithTitle(tree, L.send)!;
const pick = (tree: Tree, label: string) =>
  act(async () => {
    findAll(tree, (p) => p.accessibilityLabel === label && p.accessibilityRole === 'checkbox')[0].props.onPress();
  });
const pressSend = (tree: Tree) =>
  act(async () => {
    send(tree).props.onPress();
  });

beforeEach(async () => {
  await __resetForTests();
  await setQueueAccount('user-a');
  mockFeedbackPost.mockReset();
  jest.mocked(showToast).mockClear();
  jest.mocked(track).mockClear();
  jest.mocked(openManageSubscription).mockReset();
});

afterEach(() => {
  // Nothing on this screen reaches analytics: no reason, no count, no name.
  expect(track).not.toHaveBeenCalled();
});

test('idle: Send reason is disabled until a reason is chosen', async () => {
  const tree = await render();
  expect(send(tree).props.disabled).toBe(true);
  await pick(tree, L.reasons.too_expensive);
  expect(send(tree).props.disabled).toBe(false);
});

test('submitting: the button shows loading while the reason is sent', async () => {
  mockFeedbackPost.mockReturnValue(new Promise(() => {}));
  const tree = await render();
  await pick(tree, L.reasons.not_using);
  await pressSend(tree);
  expect(send(tree).props.loading).toBe(true);
});

test('success: posts the reason key only, thanks the user and cannot send twice', async () => {
  mockFeedbackPost.mockResolvedValue({ id: 'f1' });
  const tree = await render();
  await pick(tree, L.reasons.missing_feature);
  await pressSend(tree);
  await settle();

  expect(mockFeedbackPost).toHaveBeenCalledTimes(1);
  expect(mockFeedbackPost).toHaveBeenCalledWith({ category: 'account', message: 'leaving_reason:missing_feature' });
  expect(showToast).toHaveBeenCalledWith({ message: L.sent, tone: 'success' });
  expect(send(tree).props.disabled).toBe(true);
});

test('error: says it could not send and lets the user try again', async () => {
  mockFeedbackPost.mockRejectedValue(new Error('offline'));
  const tree = await render();
  await pick(tree, L.reasons.other);
  await pressSend(tree);
  await settle();

  expect(showToast).toHaveBeenCalledWith({ message: L.sendFailed, tone: 'error' });
  expect(send(tree).props.disabled).toBe(false);
  expect(send(tree).props.loading).toBe(false);
});

async function sendAndHold() {
  let land: (reply: unknown) => void = () => undefined;
  mockFeedbackPost.mockReturnValue(new Promise((r) => (land = r)));
  const tree = await render();
  await pick(tree, L.reasons.other);
  await pressSend(tree);
  return async (reply: unknown) => {
    land(reply);
    await settle();
    return tree;
  };
}

test('a late reply in the same account thanks the user', async () => {
  const land = await sendAndHold();
  await setQueueAccount('user-a');
  const tree = await land({ id: 'f1' });
  expect(jest.mocked(showToast).mock.calls).toEqual([[{ message: L.sent, tone: 'success' }]]);
  expect(send(tree).props.disabled).toBe(true);
  expect(send(tree).props.loading).toBe(false);
});

const isPicked = (tree: Tree, label: string) =>
  findAll(tree, (p) => p.accessibilityLabel === label && p.accessibilityRole === 'checkbox')[0].props.accessibilityState.checked;

function expectFresh(tree: Tree) {
  expect(isPicked(tree, L.reasons.other)).toBe(false);
  expect(send(tree).props.disabled).toBe(true);
  expect(send(tree).props.loading).toBe(false);
}

describe.each([
  ['sign out', closeQueueSession],
  ['switch of account', () => setQueueAccount('user-b')],
])('a reply after a %s', (_label, leave) => {
  test.each<[string, () => unknown]>([
    ['a saved reason', () => ({ id: 'f1' })],
    ['a failure', () => Promise.reject(new Error('offline'))],
    ['a malformed reply', () => ({})],
  ])('%s is dropped: no message, and the survey starts afresh', async (_kind, reply) => {
    const land = await sendAndHold();
    await act(leave);
    const tree = await land(reply());
    expect(showToast).not.toHaveBeenCalled();
    expectFresh(tree);
  });

  test('that came once the reason was sent: the next user can send one', async () => {
    const tree = await (await sendAndHold())({ id: 'f1' });
    await act(leave);
    await settle();
    expectFresh(tree);
    await pick(tree, L.reasons.other);
    expect(send(tree).props.disabled).toBe(false);
  });
});

test.each<[string, unknown]>([
  ['null', null],
  ['a list', [{ id: 'f1' }]],
  ['an empty object', {}],
  ['an id that is a number', { id: 1 }],
])('a malformed reply, %s, is a failed send and can be tried again', async (_label, reply) => {
  const tree = await (await sendAndHold())(reply);
  expect(jest.mocked(showToast).mock.calls).toEqual([[{ message: L.sendFailed, tone: 'error' }]]);
  expect(send(tree).props.disabled).toBe(false);
  expect(send(tree).props.loading).toBe(false);
});

test('after a malformed reply in the same account, the same reason can be sent again', async () => {
  const tree = await (await sendAndHold())({});
  expect(isPicked(tree, L.reasons.other)).toBe(true);
  mockFeedbackPost.mockResolvedValue({ id: 'f1' });
  await pressSend(tree);
  await settle();
  const [first, second] = mockFeedbackPost.mock.calls;
  expect(mockFeedbackPost).toHaveBeenCalledTimes(2);
  expect(second).toEqual(first);
  expect(showToast).toHaveBeenLastCalledWith({ message: L.sent, tone: 'success' });
  expect(send(tree).props.disabled).toBe(true);
});

test.each<[string, unknown]>([
  ['no id', {}],
  ['an id that is a number', { id: 1 }],
  ['a list', [{ id: 'f1' }]],
  ['text', 'f1'],
  ['null', null],
  ['no body', undefined],
])('a malformed reply, %s, after a sign out is dropped, and the survey starts afresh', async (_label, reply) => {
  const land = await sendAndHold();
  await act(closeQueueSession);
  const tree = await land(reply);
  expect(showToast).not.toHaveBeenCalled();
  expectFresh(tree);
});

test('Manage subscription opens Apple’s page, and says so when it cannot', async () => {
  const tree = await render();
  const manage = () =>
    act(async () => {
      buttonWithTitle(tree, en.subscription.manage)!.props.onPress();
    });

  jest.mocked(openManageSubscription).mockResolvedValue(true);
  await manage();
  expect(openManageSubscription).toHaveBeenCalledTimes(1);
  expect(showToast).not.toHaveBeenCalled();

  jest.mocked(openManageSubscription).mockResolvedValue(false);
  await manage();
  expect(showToast).toHaveBeenCalledWith({ message: en.profile.manageSubscriptionFailed, tone: 'error' });
});

// Round 486: the survey is one choice, so two chips tapped before the next draw leave the
// last one chosen, never both and never neither, and that is the reason sent.
test('two reason taps before the next draw: the last one is the one chosen and sent', async () => {
  mockFeedbackPost.mockResolvedValue({ id: 'f1' });
  const tree = await render();
  const chips = () => findAll(tree, (p) => p.accessibilityRole === 'checkbox' && typeof p.onPress === 'function');
  const press = (label: string) => chips().find((c) => c.props.accessibilityLabel === label)!.props.onPress as () => void;
  const [first, second] = [press(L.reasons.too_expensive), press(L.reasons.not_using)];
  await act(async () => {
    first();
    second();
  });

  const chosen = chips().filter((c) => (c.props.accessibilityState as { checked: boolean }).checked);
  expect([...new Set(chosen.map((c) => c.props.accessibilityLabel))]).toEqual([L.reasons.not_using]);
  await pressSend(tree);
  await settle();
  expect(mockFeedbackPost).toHaveBeenCalledWith({ category: 'account', message: 'leaving_reason:not_using' });
});
