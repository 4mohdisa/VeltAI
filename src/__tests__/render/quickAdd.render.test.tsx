// Food "Quick add" screen (PHASE2_ROWS.md row 5 "Quick add") — no render test
// existed for this screen before. This EXECUTES the real screen; it is not a
// source-text grep. The first two tests below render-only, so no mock was
// needed for them. The submit-path tests mock add()'s two side-effect
// modules (offline queue, toast) the same way paywallOnboardingPost.render.test.tsx
// mocks @/lib/api — a jest.fn() the test controls per-case, not the live module.
import type { ReactTestRenderer } from 'react-test-renderer';
import QuickAddScreen from '@/app/food/quick-add';
import { __resetForTests, setQueueAccount } from '@/lib/offline/queue';
import { act, allText, buttonWithTitle, renderScreen } from './helpers';

const mockRunOrQueue = jest.fn();
jest.mock('@/lib/offline/queue', () => ({
  ...jest.requireActual('@/lib/offline/queue'),
  runOrQueue: (...args: unknown[]) => mockRunOrQueue(...args),
  subscribe: () => () => undefined,
}));

const mockShowToast = jest.fn();
jest.mock('@/components/display/toastStore', () => ({
  showToast: (...args: unknown[]) => mockShowToast(...args),
}));

// The shared render/setup.ts mock always answers canGoBack() true. Row 5's
// deep-linked entry (no back stack) needs it false for one test, so this
// file overrides that one field with a jest.fn() the test can flip, keeping
// push/replace/back as the same kind of spy the shared mock uses.
const mockBack = jest.fn();
const mockCanGoBack = jest.fn(() => true);
let mockParams: { slot?: string } = {};
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: (...args: unknown[]) => mockBack(...args), canGoBack: () => mockCanGoBack() },
  useLocalSearchParams: () => mockParams,
  usePathname: () => '/food/quick-add',
  Href: {},
}));

async function pressAdd(): Promise<ReactTestRenderer> {
  const tree = renderScreen(<QuickAddScreen />);
  const button = buttonWithTitle(tree, 'Add 250 kcal')!;
  await act(async () => {
    (button.props.onPress as () => void)();
    await new Promise((r) => setImmediate(r));
  });
  return tree;
}

beforeEach(() => {
  mockRunOrQueue.mockClear();
  mockShowToast.mockClear();
  mockBack.mockClear();
  mockCanGoBack.mockReturnValue(true);
  mockParams = {};
});

test('renders the Quick add sheet title', () => {
  const tree = renderScreen(<QuickAddScreen />);
  expect(allText(tree)).toContain('Quick add');
});

test('starts on the kcal hero figure with its tap-to-type hint, not the number pad', () => {
  const tree = renderScreen(<QuickAddScreen />);
  const text = allText(tree);
  expect(text).toContain('kcal · tap to type');
  expect(text).toContain('250');
});

test('a write the queue keeps for later shows the offline toast, not the error toast', async () => {
  mockRunOrQueue.mockResolvedValueOnce(null);

  await pressAdd();

  expect(mockRunOrQueue).toHaveBeenCalledTimes(1);
  expect(mockShowToast).toHaveBeenCalledTimes(1);
  expect(mockShowToast).toHaveBeenCalledWith(
    expect.objectContaining({ message: "Added 250 kcal — will sync when you're back online.", tone: 'success' }),
  );
});

test('a write the server refuses shows the error toast and keeps the sheet open', async () => {
  mockRunOrQueue.mockRejectedValueOnce(new Error('Bad Request'));

  await pressAdd();

  expect(mockShowToast).toHaveBeenCalledTimes(1);
  expect(mockShowToast).toHaveBeenCalledWith(
    expect.objectContaining({ message: "Couldn't add that — try again.", tone: 'error' }),
  );
  expect(mockBack).not.toHaveBeenCalled();
});

test('while the add request is in flight, the submit control shows its loading state', async () => {
  // Never resolves within this test's lifetime: add() stays suspended on this
  // await, so submitting (and therefore the Button's loading prop) stays true
  // for as long as the assertion below needs it to.
  mockRunOrQueue.mockImplementationOnce(() => new Promise(() => {}));

  const tree = await pressAdd();

  const button = buttonWithTitle(tree, 'Add 250 kcal')!;
  expect(button.props.loading).toBe(true);
});

test('pressing Add twice while the first request is still pending writes exactly once', async () => {
  // Never resolves within this test's lifetime, so the first add() is still
  // in flight (submitting stays true) when the second press fires.
  mockRunOrQueue.mockImplementationOnce(() => new Promise(() => {}));

  const tree = await pressAdd();
  const button = buttonWithTitle(tree, 'Add 250 kcal')!;
  await act(async () => {
    (button.props.onPress as () => void)();
    await new Promise((r) => setImmediate(r));
  });

  expect(mockRunOrQueue).toHaveBeenCalledTimes(1);
});

test('when router.canGoBack() is false, a successful add keeps the sheet open and does not navigate back', async () => {
  mockCanGoBack.mockReturnValue(false);
  mockRunOrQueue.mockResolvedValueOnce({ id: 'log-1' });

  const tree = await pressAdd();

  expect(mockBack).not.toHaveBeenCalled();
  expect(allText(tree)).toContain('Quick add');
});

// DESIGN_INTENT.md Fix list 1: the meal from "Add to breakfast" reaches the add.
// Only Date is faked, at 7 pm (a dinner hour), so the async flushes run on real timers.
describe('meal slot from ?slot', () => {
  beforeAll(() => {
    jest.useFakeTimers({
      now: new Date(2026, 10, 27, 19, 0, 0),
      doNotFake: ['nextTick', 'setImmediate', 'clearImmediate', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'queueMicrotask', 'requestAnimationFrame', 'cancelAnimationFrame', 'requestIdleCallback', 'cancelIdleCallback', 'performance', 'hrtime'],
    });
  });
  afterAll(() => {
    jest.useRealTimers();
  });

  test.each([
    ['a breakfast slot logs to breakfast', { slot: 'Breakfast' }, 'Breakfast'],
    ['no slot logs to the meal for the time of day', {}, 'Dinner'],
    ['an unknown slot falls back to the meal for the time of day', { slot: 'breakfast' }, 'Dinner'],
  ])('%s', async (_label, params, expected) => {
    mockParams = params;
    mockRunOrQueue.mockResolvedValueOnce({ id: 'log-1' });
    await pressAdd();
    expect(mockRunOrQueue.mock.calls[0].slice(0, 2)).toEqual(['/api/food/logs', expect.objectContaining({ meal_type: expected })]);
  });
});

describe('a save still being sent', () => {
  /** Presses Add with the write held; `end` lets it succeed or fail later. */
  async function heldAdd() {
    let end = { saved: () => undefined as void, failed: () => undefined as void };
    mockRunOrQueue.mockReturnValueOnce(
      new Promise((resolve, reject) => {
        end = { saved: () => resolve({ id: 'log-1' }), failed: () => reject(new Error('Bad Request')) };
      }),
    );
    const tree = renderScreen(<QuickAddScreen />);
    await act(async () => (buttonWithTitle(tree, 'Add 250 kcal')!.props.onPress as () => void)());
    expect(mockRunOrQueue).toHaveBeenCalledTimes(1);
    return { tree, end };
  }
  const settle = () =>
    act(async () => {
      await new Promise((r) => setImmediate(r));
    });
  /** Add is ready again, and the next tap sends a second save. */
  async function expectReady(tree: ReactTestRenderer) {
    expect(buttonWithTitle(tree, 'Add 250 kcal')!.props.loading).toBe(false);
    mockRunOrQueue.mockResolvedValueOnce({ id: 'log-2' });
    await act(async () => (buttonWithTitle(tree, 'Add 250 kcal')!.props.onPress as () => void)());
    await settle();
    expect(mockRunOrQueue).toHaveBeenCalledTimes(2);
  }

  beforeEach(async () => {
    await __resetForTests();
    await setQueueAccount('user-a');
  });
  afterEach(() => act(() => setQueueAccount(null)));

  test('saved after a sign out shows no toast, does not go back, and Add is ready again', async () => {
    const { tree, end } = await heldAdd();
    await act(() => setQueueAccount(null));
    end.saved();
    await settle();
    expect(mockShowToast).not.toHaveBeenCalled();
    expect(mockBack).not.toHaveBeenCalled();
    await expectReady(tree);
  });

  test('failed after a switch of account shows no failed toast, and Add is ready again', async () => {
    const { tree, end } = await heldAdd();
    await act(() => setQueueAccount('user-b'));
    end.failed();
    await settle();
    expect(mockShowToast).not.toHaveBeenCalled();
    await expectReady(tree);
  });

  test('saved in the same account shows the saved toast and goes back', async () => {
    const { end } = await heldAdd();
    end.saved();
    await settle();
    expect(mockShowToast).toHaveBeenCalledTimes(1);
    expect(mockShowToast).toHaveBeenCalledWith(expect.objectContaining({ tone: 'success' }));
    expect(mockBack).toHaveBeenCalledTimes(1);
  });
});
