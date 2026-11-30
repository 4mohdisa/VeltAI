// PHASE4_ROWS.md row 31: a toast of RecipesList names a recipe of the account signed in only.
// Real list, toast store and queue; the recipe requests are mocked.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import { useToastStore } from '@/components/display/toastStore';
import { RecipesList } from '@/components/food/RecipesList';
import { api, type Recipe } from '@/lib/api';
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
  return { ...actual, api: { ...actual.api, recipes: { list: jest.fn(), log: jest.fn() } } };
});

jest.mock('@/lib/storage/secureStore', () => ({
  ...jest.requireActual('@/lib/storage/secureStore'),
  setItem: jest.fn().mockResolvedValue(true),
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const CHILI: Recipe = {
  id: 'recipe-1',
  user_id: 'user-a',
  name: 'Chili',
  description: null,
  total_calories: 1600,
  total_protein: 120,
  total_carbs: 140,
  total_fat: 60,
  total_fibre: 40,
  serving_count: 4,
  ingredients: [],
  created_at: '2026-11-01T12:00:00Z',
  updated_at: '2026-11-01T12:00:00Z',
};
const CURRY: Recipe = { ...CHILI, id: 'recipe-2', user_id: 'user-b', name: 'Curry' };
const LOGGED = { tone: 'success', message: expect.stringContaining('Chili') };
const NOT_LOGGED = { tone: 'error', message: expect.stringContaining('Chili') };
const LEAVING: [string, () => Promise<void>][] = [
  ['a switch to B', () => setQueueAccount('user-b')],
  ['a sign-out', closeQueueSession],
];
const ENDS = ['answer', 'fail'] as const;

const list = api.recipes.list as jest.Mock;
const log = api.recipes.log as jest.Mock;

type Tree = ReturnType<typeof renderScreen>;

const settleAfter = (step: () => unknown) =>
  act(async () => {
    await step();
    await new Promise((r) => setImmediate(r));
  });

/** The next log stays on the wire until it is answered or fails. */
function holdLog() {
  let answer: () => void = () => undefined;
  let fail: () => void = () => undefined;
  log.mockReturnValueOnce(
    new Promise((resolve, reject) => {
      answer = () => resolve({ created: 1 });
      fail = () => reject(new Error('offline'));
    }),
  );
  return { answer: () => answer(), fail: () => fail() };
}

async function render() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <RecipesList onNew={jest.fn()} />
    </SafeAreaProvider>,
  );
  await settleAfter(() => undefined);
  return tree;
}

const pressLog = (tree: Tree, label?: string) =>
  settleAfter(findAll(tree, (p) => p.title === 'Log' && p.accessibilityLabel === label)[0].props.onPress as () => void);

async function logChili(tree: Tree) {
  await pressLog(tree, 'Log Chili');
  await pressLog(tree);
}

const toast = () => useToastStore.getState().current;
const hasText = (tree: Tree, text: string) => findAll(tree, (p) => p.children === text).length > 0;

beforeEach(async () => {
  list.mockReset().mockResolvedValue([CHILI]);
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
  ] as const)("after A's log's %s: the toast was shown, and goes", async (end, shown) => {
    const held = holdLog();
    const tree = await render();
    await logChili(tree);
    await settleAfter(held[end]);
    expect(toast()).toMatchObject(shown);

    list.mockResolvedValue([CURRY]);
    await settleAfter(leave);
    expect(toast()).toBeNull();
    expect(hasText(tree, 'Curry')).toBe(true);
  });

  test.each(ENDS)("before A's log's %s: no toast is shown", async (end) => {
    const held = holdLog();
    const tree = await render();
    await logChili(tree);
    await settleAfter(leave);
    await settleAfter(held[end]);
    expect(toast()).toBeNull();
    expect(log).toHaveBeenCalledTimes(1);
  });

  test.each(ENDS.flatMap((end) => [0, 1, 2, 3, 4, 5, 6, 8, 12].map((ticks) => [end, ticks] as const)))(
    "after A's log's %s by %i microtasks, in the same tick: no toast is left",
    async (end, ticks) => {
      const held = holdLog();
      const tree = await render();
      await logChili(tree);
      await settleAfter(async () => {
        held[end]();
        for (let i = 0; i < ticks; i++) await Promise.resolve();
        await leave();
      });
      expect(toast()).toBeNull();
    },
  );

  test('a toast of another part of the app stays', async () => {
    const tree = await render();
    await logChili(tree);
    useToastStore.getState().show({ message: 'Other' });
    await settleAfter(leave);
    expect(toast()).toMatchObject({ message: 'Other' });
  });
});

test('a log that fails while the queue still stores the switch to B shows no toast', async () => {
  const held = holdLog();
  const tree = await render();
  await logChili(tree);
  let store: (isSaved: boolean) => void = () => undefined;
  jest.mocked(setItem).mockReturnValueOnce(new Promise((resolve) => (store = resolve)));
  let switching: Promise<void> | undefined;
  await settleAfter(() => {
    switching = setQueueAccount('user-b');
  });
  await settleAfter(held.fail);
  expect(toast()).toBeNull();

  await settleAfter(() => {
    store(true);
    return switching;
  });
  expect(toast()).toBeNull();
});

test('in the same account a log shows its toast, which stays when the list is left', async () => {
  const tree = await render();
  await logChili(tree);
  expect(log).toHaveBeenCalledTimes(1);
  expect(log).toHaveBeenCalledWith('recipe-1', 1, expect.any(String), expect.any(String));
  expect(toast()).toMatchObject(LOGGED);

  await settleAfter(unmountAll);
  expect(toast()).toMatchObject(LOGGED);
});

test('in the same account a failed refresh of a loaded list keeps the list and shows no error', async () => {
  list.mockResolvedValueOnce([CHILI]).mockRejectedValueOnce(new Error('offline'));
  const tree = await render();
  await logChili(tree);
  expect(list).toHaveBeenCalledTimes(2);
  expect(hasText(tree, 'Chili')).toBe(true);
  expect(toast()).toMatchObject(LOGGED);
});
