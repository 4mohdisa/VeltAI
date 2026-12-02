// PHASE3_ROWS.md row 13, RecipesList no-data states. A failed recipes
// load shows ErrorState, not "No recipes yet"; an empty list still shows
// the empty copy; a loaded recipe shows its translated per-serving line.
// Also an account switch: a read or log answered after it changes nothing for the
// next account. The mocked session ends before it is announced, as in the queue.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import { RecipesList } from '@/components/food/RecipesList';
import { useToastStore } from '@/components/display/toastStore';
import { api, type Recipe } from '@/lib/api';
import { act, findAll, renderScreen, unmountAll } from './helpers';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useFocusEffect: (cb: () => void) => {
    const { useEffect, useSyncExternalStore } = jest.requireActual<typeof import('react')>('react');
    const isFocused = useSyncExternalStore(mockFocus.subscribe, () => mockFocus.isFocused);
    useEffect(() => (isFocused ? cb() : undefined), [cb, isFocused]);
  },
}));

const mockFocus = {
  isFocused: true,
  listeners: new Set<() => void>(),
  subscribe: (listener: () => void) => {
    mockFocus.listeners.add(listener);
    return () => mockFocus.listeners.delete(listener);
  },
};

const setFocused = (isFocused: boolean) =>
  settle(() => {
    mockFocus.isFocused = isFocused;
    mockFocus.listeners.forEach((listener) => listener());
  });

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
    api: { ...actual.api, recipes: { list: jest.fn(), log: jest.fn() }, foodLogs: { list: jest.fn().mockResolvedValue([]) } },
  };
});

jest.mock('@/lib/offline/queue', () => {
  let session = 1;
  const listeners = new Set<() => void>();
  return {
    ...jest.requireActual('@/lib/offline/queue'),
    queueSession: () => session,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    endSession: () => {
      session += 1;
    },
    announceSession: () => listeners.forEach((listener) => listener()),
  };
});

const { endSession, announceSession } = jest.requireMock<{
  endSession: () => void;
  announceSession: () => void;
}>('@/lib/offline/queue');

const list = api.recipes.list as jest.Mock;
const log = api.recipes.log as jest.Mock;

beforeEach(() => {
  mockFocus.isFocused = true;
  list.mockReset();
  log.mockReset();
  useToastStore.getState().dismiss();
});

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

async function renderList() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <RecipesList onNew={jest.fn()} />
    </SafeAreaProvider>,
  );
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
  return tree;
}

type Tree = Awaited<ReturnType<typeof renderList>>;
const hasText = (tree: Tree, text: string) => findAll(tree, (p) => p.children === text).length > 0;

test('a failed load shows the error copy, not the empty copy', async () => {
  list.mockRejectedValue(new Error('Network request failed'));
  const tree = await renderList();
  expect(hasText(tree, 'We hit a snag loading this. Please try again.')).toBe(true);
  expect(hasText(tree, 'No recipes yet')).toBe(false);
});

test('an empty list with no error shows the empty copy', async () => {
  list.mockResolvedValue([]);
  const tree = await renderList();
  expect(hasText(tree, 'No recipes yet')).toBe(true);
  expect(hasText(tree, 'We hit a snag loading this. Please try again.')).toBe(false);
});

const CHILI: Recipe = {
  id: 'recipe-1',
  user_id: 'user-1',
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

test('a loaded recipe shows the translated per-serving line and a named Log label', async () => {
  list.mockResolvedValue([CHILI]);
  const tree = await renderList();
  expect(hasText(tree, '400 kcal / serving · Makes 4')).toBe(true);
  expect(findAll(tree, (p) => p.accessibilityLabel === 'Log Chili').length).toBeGreaterThan(0);
});

const CURRY: Recipe = { ...CHILI, id: 'recipe-2', user_id: 'user-2', name: 'Curry' };
const ERROR_COPY = 'We hit a snag loading this. Please try again.';

type Held<T> = { promise: Promise<T>; resolve: (answer: T) => void; reject: (e: Error) => void };

function hold<T>(): Held<T> {
  let resolve!: Held<T>['resolve'];
  let reject!: Held<T>['reject'];
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

async function settle(change: () => void) {
  await act(async () => {
    change();
    await new Promise((r) => setImmediate(r));
  });
}

async function pressLog(tree: Tree, label?: string) {
  const buttons = findAll(tree, (p) => p.title === 'Log' && p.accessibilityLabel === label);
  await settle(() => (buttons[0].props.onPress as () => void)());
}

const hasOpenSheet = (tree: Tree) => findAll(tree, (p) => p.visible === true).length > 0;

async function switchAccount() {
  await settle(() => {
    endSession();
    announceSession();
  });
}

test('a list that arrives after an account switch is not shown, before or after the switch is announced', async () => {
  const early = hold<Recipe[]>();
  const late = hold<Recipe[]>();
  list.mockReturnValueOnce(early.promise).mockReturnValueOnce(late.promise).mockResolvedValueOnce([CURRY]);
  const tree = await renderList();

  await settle(endSession);
  await settle(() => early.resolve([CHILI]));
  expect(hasText(tree, 'Chili')).toBe(false);
  await settle(announceSession);
  await switchAccount();
  await settle(() => late.resolve([CHILI]));

  expect(hasText(tree, 'Curry')).toBe(true);
  expect(hasText(tree, 'Chili')).toBe(false);
});

test('a read that fails after an account switch shows no error, before or after the switch is announced', async () => {
  const early = hold<Recipe[]>();
  const late = hold<Recipe[]>();
  list.mockReturnValueOnce(early.promise).mockReturnValueOnce(late.promise).mockResolvedValueOnce([]);
  const tree = await renderList();

  await settle(endSession);
  await settle(() => early.reject(new Error('Network request failed')));
  expect(hasText(tree, ERROR_COPY)).toBe(false);
  await settle(announceSession);
  await switchAccount();
  await settle(() => late.reject(new Error('Network request failed')));

  expect(hasText(tree, 'No recipes yet')).toBe(true);
  expect(hasText(tree, ERROR_COPY)).toBe(false);
});

test('an account switch clears the list and the open sheet', async () => {
  list.mockResolvedValueOnce([CHILI]).mockResolvedValueOnce([CURRY]);
  const tree = await renderList();
  await pressLog(tree, 'Log Chili');
  expect(hasOpenSheet(tree)).toBe(true);

  await switchAccount();

  expect(hasOpenSheet(tree)).toBe(false);
  expect(hasText(tree, 'Chili')).toBe(false);
  expect(hasText(tree, 'Curry')).toBe(true);
});

test('Log in the sheet of a session that is over sends nothing', async () => {
  list.mockResolvedValueOnce([CHILI]).mockResolvedValueOnce([CURRY]);
  const tree = await renderList();
  await pressLog(tree, 'Log Chili');

  await settle(endSession);
  await pressLog(tree);
  await settle(announceSession);

  expect(log).not.toHaveBeenCalled();
});

test.each([
  ['saved', (held: Held<unknown>) => held.resolve({ created: 1 })],
  ['failed', (held: Held<unknown>) => held.reject(new Error('Network request failed'))],
])('a log %s after an account switch shows no toast and reloads no list', async (_outcome, answer) => {
  const held = hold<unknown>();
  list.mockResolvedValueOnce([CHILI]).mockResolvedValueOnce([CURRY]);
  log.mockReturnValueOnce(held.promise);
  const tree = await renderList();
  await pressLog(tree, 'Log Chili');
  await pressLog(tree);
  expect(log).toHaveBeenCalledTimes(1);

  await switchAccount();
  await settle(() => answer(held));

  expect(useToastStore.getState().current).toBeNull();
  expect(list).toHaveBeenCalledTimes(2);
  expect(hasText(tree, 'Curry')).toBe(true);
});

test('a log saved in the same session shows the toast, closes the sheet and reloads the list', async () => {
  list.mockResolvedValue([CHILI]);
  log.mockResolvedValueOnce({ created: 1 });
  const tree = await renderList();
  await pressLog(tree, 'Log Chili');
  await pressLog(tree);

  expect(useToastStore.getState().current).toMatchObject({ tone: 'success' });
  expect(hasOpenSheet(tree)).toBe(false);
  expect(list).toHaveBeenCalledTimes(2);
});

test("two presses on the sheet's Log in the same moment log the recipe once", async () => {
  list.mockResolvedValue([CHILI]);
  log.mockResolvedValue({ created: 1 });
  const tree = await renderList();
  await pressLog(tree, 'Log Chili');

  const sheetLog = findAll(tree, (p) => p.title === 'Log' && p.accessibilityLabel === undefined)[0];
  await settle(() => {
    (sheetLog.props.onPress as () => void)();
    (sheetLog.props.onPress as () => void)();
  });
  expect(log).toHaveBeenCalledTimes(1);
});

test('a failed refresh keeps the recipes under a notice, and Try again reads again', async () => {
  list.mockResolvedValueOnce([CHILI]).mockRejectedValueOnce(new Error('Network request failed'));
  const tree = await renderList();
  expect(hasText(tree, ERROR_COPY)).toBe(false);

  await setFocused(false);
  await setFocused(true);
  expect(hasText(tree, 'Chili')).toBe(true);
  expect(hasText(tree, ERROR_COPY)).toBe(true);

  list.mockResolvedValueOnce([CURRY]);
  const retry = findAll(tree, (p) => p.accessibilityLabel === 'Try again' && typeof p.onPress === 'function')[0];
  await settle(retry.props.onPress as () => void);
  expect(list).toHaveBeenCalledTimes(3);
  expect(hasText(tree, 'Curry')).toBe(true);
  expect(hasText(tree, ERROR_COPY)).toBe(false);
});

describe.each([
  ['another screen opens over the list', () => setFocused(false)],
  ['the list is closed', () => settle(unmountAll)],
])('%s', (_label, leave) => {
  test.each([
    ['success', () => log.mockResolvedValueOnce({ created: 1 })],
    ['error', () => log.mockRejectedValueOnce(new Error('Network request failed'))],
  ])("the list's %s toast goes", async (tone, answer) => {
    list.mockResolvedValue([CHILI]);
    answer();
    const tree = await renderList();
    await pressLog(tree, 'Log Chili');
    await pressLog(tree);
    expect(useToastStore.getState().current).toMatchObject({ tone });

    await leave();
    expect(useToastStore.getState().current).toBeNull();
  });

  test('a toast of another part of the app stays', async () => {
    list.mockResolvedValue([CHILI]);
    log.mockResolvedValueOnce({ created: 1 });
    const tree = await renderList();
    await pressLog(tree, 'Log Chili');
    await pressLog(tree);
    useToastStore.getState().show({ message: 'Other' });

    await leave();
    expect(useToastStore.getState().current).toMatchObject({ message: 'Other' });
  });
});

test('a focus read answered after the read that follows a log does not bring back the older list', async () => {
  const focusRead = hold<Recipe[]>();
  const afterLogRead = hold<Recipe[]>();
  list.mockResolvedValueOnce([CHILI]).mockReturnValueOnce(focusRead.promise).mockReturnValueOnce(afterLogRead.promise);
  log.mockResolvedValueOnce({ entries_created: 1 });
  const tree = await renderList();

  await setFocused(false);
  await setFocused(true);
  await pressLog(tree, 'Log Chili');
  await pressLog(tree);
  expect(list).toHaveBeenCalledTimes(3);

  await settle(() => afterLogRead.resolve([CHILI, CURRY]));
  await settle(() => focusRead.resolve([CHILI]));
  expect(hasText(tree, 'Curry')).toBe(true);
});
