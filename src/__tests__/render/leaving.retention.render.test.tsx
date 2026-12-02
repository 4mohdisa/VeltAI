// PHASE4_ROWS.md row 9: Send reason on Thinking of leaving (src/app/profile/leaving.tsx) shows
// its spinner only on the next render, so a second tap in the same frame reaches the handler
// too. Either way the reason is posted once, with one toast: a saved one ends in the done
// state, a failed one in the error and a Send that works again. leavingSendReason covers the
// single taps.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import LeavingScreen from '@/app/profile/leaving';
import { useToastStore } from '@/components/display/toastStore';
import type { RetentionSummary } from '@/lib/api';
import en from '@/lib/i18n/locales/en.json';
import { __resetForTests, setQueueAccount } from '@/lib/offline/queue';
import { act, buttonWithTitle, findAll, renderScreen, unmountAll } from './helpers';

const mockPost = jest.fn();
jest.mock('@/lib/api', () => ({
  api: {
    retention: {
      summary: (): Promise<RetentionSummary> =>
        Promise.resolve({ meals_last_30_days: 3, workouts_last_30_days: 2, current_streak_days: 1 }),
    },
    feedback: { post: (...args: unknown[]) => mockPost(...args) },
  },
}));
jest.mock('@/lib/billing/subscriptionLinks', () => ({
  isManageSubscriptionAvailable: () => true,
  openManageSubscription: jest.fn(),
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

/** Each post waits until `answerAll` settles it as saved or failed. */
let held: ((saved: boolean) => void)[] = [];
let stopToasts = () => {};
const answerAll = async (saved: boolean) => {
  held.splice(0).forEach((answer) => answer(saved));
  await settle();
};

beforeEach(async () => {
  await __resetForTests();
  await setQueueAccount('user-a');
  useToastStore.setState({ current: null });
  held = [];
  mockPost
    .mockReset()
    .mockImplementation(
      () => new Promise((resolve, reject) => held.push((saved) => (saved ? resolve({ id: 'f1' }) : reject(new Error('offline'))))),
    );
});

afterEach(async () => {
  await answerAll(true);
  stopToasts();
  unmountAll();
  await act(() => setQueueAccount(null));
});

/** Renders the screen with a reason chosen, then taps Send twice in one frame. */
async function doubleTapSend() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <LeavingScreen />
    </SafeAreaProvider>,
  );
  await settle();
  act(() =>
    findAll(tree, (p) => p.accessibilityLabel === L.reasons.other && p.accessibilityRole === 'checkbox')[0].props.onPress(),
  );
  const toasts: string[] = [];
  stopToasts = useToastStore.subscribe((s, prev) => {
    if (s.current && s.current !== prev.current) toasts.push(s.current.message);
  });
  const press = buttonWithTitle(tree, L.send)!.props.onPress as () => void;
  act(() => {
    press();
    press();
  });
  expect(mockPost).toHaveBeenCalledTimes(1);
  return { send: () => buttonWithTitle(tree, L.send)!, toasts };
}

test('a saved reason, tapped twice, is posted once and ends in the done state', async () => {
  const { send, toasts } = await doubleTapSend();
  await answerAll(true);
  expect(toasts).toEqual([L.sent]);
  expect(send().props).toMatchObject({ disabled: true, loading: false });
});

test('a failed reason, tapped twice, shows the error once and Send works again', async () => {
  const { send, toasts } = await doubleTapSend();
  await answerAll(false);
  expect(toasts).toEqual([L.sendFailed]);
  expect(send().props).toMatchObject({ disabled: false, loading: false });

  act(() => send().props.onPress());
  expect(mockPost).toHaveBeenCalledTimes(2);
  await answerAll(true);
  expect(toasts).toEqual([L.sendFailed, L.sent]);
  expect(send().props).toMatchObject({ disabled: true, loading: false });
});
