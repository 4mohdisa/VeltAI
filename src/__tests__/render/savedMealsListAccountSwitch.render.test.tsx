// PHASE4_ROWS.md row 31: the saved meals list shows, logs and names meals of the account signed
// in only, and two logs at once keep their own spinners. Real list, toast store and queue; the
// saved meal requests are mocked.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import { useToastStore } from '@/components/display/toastStore';
import { SavedMealsList } from '@/components/food/SavedMealsList';
import { api, type SavedMeal } from '@/lib/api';
import en from '@/lib/i18n/locales/en.json';
import { closeQueueSession, setQueueAccount } from '@/lib/offline/queue';
import { setItem } from '@/lib/storage/secureStore';
import { act, findAll, renderScreen, unmountAll } from './helpers';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useFocusEffect: (cb: () => void) => jest.requireActual('react').useEffect(cb, [cb]),
}));

jest.mock('@/lib/design/reduceMotion', () => ({ useReduceMotion: jest.fn(() => true) }));

jest.mock('@/components/display/LoadingSkeleton', () => ({
  Skeleton: () => null,
  SkeletonCard: () => null,
  SkeletonList: () => null,
}));

jest.mock('@/lib/api', () => {
  const actual = jest.requireActual('@/lib/api');
  return {
    ...actual,
    api: { ...actual.api, savedMeals: { list: jest.fn(), log: jest.fn() }, foodLogs: { list: jest.fn().mockResolvedValue([]) } },
  };
});

jest.mock('@/lib/storage/secureStore', () => ({
  ...jest.requireActual('@/lib/storage/secureStore'),
  setItem: jest.fn().mockResolvedValue(true),
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const BOWL: SavedMeal = {
  id: 'meal-1',
  user_id: 'user-a',
  name: 'Bowl',
  meal_type: 'breakfast',
  total_calories: 420,
  total_protein: 28,
  total_carbs: 45,
  total_fat: 12,
  total_fibre: 6,
  items: [],
  logged_count: 2,
  last_logged: null,
  auto_generated: false,
  created_at: '2026-11-01T12:00:00Z',
};
const TOAST: SavedMeal = { ...BOWL, id: 'meal-2', name: 'Toast' };
const CURRY: SavedMeal = { ...BOWL, id: 'meal-3', user_id: 'user-b', name: 'Curry' };
const LOGGED = { tone: 'success', message: 'Logged Bowl.' };
const NOT_LOGGED = { tone: 'error', message: expect.stringContaining('Bowl') };
const LEAVING: [string, () => Promise<void>][] = [
  ['a switch to B', () => setQueueAccount('user-b')],
  ['a sign-out', closeQueueSession],
];
const ENDS = ['answer', 'fail'] as const;

const list = api.savedMeals.list as jest.Mock;
const log = api.savedMeals.log as jest.Mock;

type Tree = ReturnType<typeof renderScreen>;

const settleAfter = (step: () => unknown) =>
  act(async () => {
    await step();
    await new Promise((r) => setImmediate(r));
  });

/** The next request stays on the wire until it is answered or fails. */
function hold(request: jest.Mock, data: unknown) {
  let answer: () => void = () => undefined;
  let fail: () => void = () => undefined;
  request.mockReturnValueOnce(
    new Promise((resolve, reject) => {
      answer = () => resolve(data);
      fail = () => reject(new Error('offline'));
    }),
  );
  return { answer: () => answer(), fail: () => fail() };
}

const holdLog = () => hold(log, { created: 1 });

async function render() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <SavedMealsList />
    </SafeAreaProvider>,
  );
  await settleAfter(() => undefined);
  return tree;
}

const logButtons = (tree: Tree) =>
  findAll(tree, (p) => p.title === en.savedMeals.logNow).map((n) => n.props as { loading: boolean; onPress: () => void });
const pressLog = (tree: Tree, index = 0) => settleAfter(logButtons(tree)[index].onPress);
const spinners = (tree: Tree) => logButtons(tree).map((button) => button.loading);

const toast = () => useToastStore.getState().current;
const hasText = (tree: Tree, text: string) => findAll(tree, (p) => p.children === text).length > 0;

function expectOnlyB(tree: Tree) {
  expect(hasText(tree, 'Curry')).toBe(true);
  for (const text of ['Bowl', en.errorState.message]) expect(hasText(tree, text)).toBe(false);
}

/** Ends A's session, and keeps its end from the list until what comes back is called. */
async function leaveUnannounced() {
  let store: (isSaved: boolean) => void = () => undefined;
  jest.mocked(setItem).mockReturnValueOnce(new Promise((resolve) => (store = resolve)));
  let switching: Promise<void> | undefined;
  await settleAfter(() => {
    switching = setQueueAccount('user-b');
  });
  return () =>
    settleAfter(() => {
      store(true);
      return switching;
    });
}

beforeEach(async () => {
  list.mockReset().mockResolvedValue([BOWL]);
  log.mockReset().mockResolvedValue({ created: 1 });
  useToastStore.getState().dismiss();
  await setQueueAccount('user-a');
});

afterEach(async () => {
  unmountAll();
  await setQueueAccount(null);
});

describe.each(LEAVING)('%s', (_label, leave) => {
  test.each([
    ['answer', LOGGED],
    ['fail', NOT_LOGGED],
  ] as const)("after A's log's %s: the list and the toast were shown, and go", async (end, shown) => {
    const held = holdLog();
    const tree = await render();
    await pressLog(tree);
    await settleAfter(held[end]);
    expect(hasText(tree, 'Bowl')).toBe(true);
    expect(toast()).toMatchObject(shown);

    list.mockResolvedValue([CURRY]);
    await settleAfter(leave);
    expect(toast()).toBeNull();
    expectOnlyB(tree);
  });

  test.each(ENDS)("before A's log's %s: no toast is shown and no list is read again", async (end) => {
    const held = holdLog();
    const tree = await render();
    await pressLog(tree);
    list.mockResolvedValue([CURRY]);
    await settleAfter(leave);
    await settleAfter(held[end]);
    expect(toast()).toBeNull();
    expect(list).toHaveBeenCalledTimes(2);
    expectOnlyB(tree);
  });

  test.each(ENDS)("before A's list's %s: it is dropped", async (end) => {
    const held = hold(list, [BOWL]);
    const tree = await render();
    list.mockResolvedValue([CURRY]);
    await settleAfter(leave);
    await settleAfter(held[end]);
    expectOnlyB(tree);
  });

  test('a toast of another part of the app stays', async () => {
    const tree = await render();
    await pressLog(tree);
    useToastStore.getState().show({ message: 'Other' });
    await settleAfter(leave);
    expect(toast()).toMatchObject({ message: 'Other' });
  });
});

describe('while the queue still stores the switch to B', () => {
  test.each(ENDS)("A's list's %s changes nothing", async (end) => {
    const held = hold(list, [BOWL]);
    const tree = await render();
    const announce = await leaveUnannounced();
    await settleAfter(held[end]);
    for (const text of ['Bowl', en.errorState.message]) expect(hasText(tree, text)).toBe(false);

    list.mockResolvedValue([CURRY]);
    await announce();
    expectOnlyB(tree);
  });

  test.each(ENDS)("A's log's %s shows no toast", async (end) => {
    const held = holdLog();
    const tree = await render();
    await pressLog(tree);
    const announce = await leaveUnannounced();
    await settleAfter(held[end]);
    expect(toast()).toBeNull();
    await announce();
  });

  test("Log now on A's meal sends nothing", async () => {
    const tree = await render();
    const announce = await leaveUnannounced();
    await pressLog(tree);
    expect(log).not.toHaveBeenCalled();
    await announce();
  });
});

describe('in the same account', () => {
  test('a log shows its toast, which stays while the list is on screen', async () => {
    const tree = await render();
    await pressLog(tree);
    expect(log).toHaveBeenCalledTimes(1);
    expect(log).toHaveBeenCalledWith('meal-1', expect.any(String), expect.any(String));
    expect(list).toHaveBeenCalledTimes(2);
    expect(toast()).toMatchObject(LOGGED);
  });

  test('two presses on Log now in the same moment log the meal once', async () => {
    const tree = await render();
    const [button] = logButtons(tree);
    await settleAfter(() => {
      button.onPress();
      button.onPress();
    });
    expect(log).toHaveBeenCalledTimes(1);
  });

  test.each(ENDS)('two logs at once keep their own spinners until their own %s', async (end) => {
    list.mockResolvedValue([BOWL, TOAST]);
    const first = holdLog();
    const second = holdLog();
    const tree = await render();
    expect(spinners(tree)).toEqual([false, false]);

    await pressLog(tree, 0);
    await pressLog(tree, 1);
    expect(spinners(tree)).toEqual([true, true]);

    await settleAfter(second[end]);
    expect(spinners(tree)).toEqual([true, false]);

    await settleAfter(first[end]);
    expect(spinners(tree)).toEqual([false, false]);
    expect(log).toHaveBeenCalledTimes(2);
  });

  test('a failed reload keeps the meals under a notice, and Try again reads again', async () => {
    list.mockResolvedValueOnce([BOWL]).mockRejectedValueOnce(new Error('offline'));
    const tree = await render();
    expect(hasText(tree, en.errorState.message)).toBe(false);

    await pressLog(tree);
    expect(hasText(tree, 'Bowl')).toBe(true);
    expect(hasText(tree, en.errorState.message)).toBe(true);

    const retry = findAll(tree, (p) => p.accessibilityLabel === en.common.tryAgain && typeof p.onPress === 'function')[0];
    await settleAfter(retry.props.onPress as () => void);
    expect(list).toHaveBeenCalledTimes(3);
    expect(hasText(tree, 'Bowl')).toBe(true);
    expect(hasText(tree, en.errorState.message)).toBe(false);
  });
});
