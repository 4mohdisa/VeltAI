// PHASE3_ROWS.md row 13, SavedMealsList no-data states. A failed saved-meals
// load shows ErrorState, not "No saved meals yet"; an empty list still shows
// the empty copy. PHASE4_ROWS.md row 31: a failed refresh on return shows the
// notice, and the list's toast goes when the list is left.
import { useToastStore } from '@/components/display/toastStore';
import { SavedMealsList } from '@/components/food/SavedMealsList';
import { api, type SavedMeal } from '@/lib/api';
import { selectedFoodDate } from '@/lib/data/foodStore';
import en from '@/lib/i18n/locales/en.json';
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
    api: { ...actual.api, savedMeals: { list: jest.fn(), log: jest.fn() }, foodLogs: { list: jest.fn() } },
  };
});

const list = api.savedMeals.list as jest.Mock;
const log = api.savedMeals.log as jest.Mock;
const dayRows = api.foodLogs.list as jest.Mock;

const settle = (step: () => unknown = () => undefined) =>
  act(async () => {
    await step();
    await new Promise((r) => setImmediate(r));
  });

const setFocused = (isFocused: boolean) =>
  settle(() => {
    mockFocus.isFocused = isFocused;
    mockFocus.listeners.forEach((listener) => listener());
  });

beforeEach(() => {
  mockFocus.isFocused = true;
  list.mockReset();
  log.mockReset();
  dayRows.mockReset().mockResolvedValue([]);
  useToastStore.getState().dismiss();
});

afterEach(unmountAll);

async function renderList() {
  const tree = renderScreen(<SavedMealsList />);
  await settle();
  return tree;
}

type Tree = Awaited<ReturnType<typeof renderList>>;
const hasText = (tree: Tree, text: string) => findAll(tree, (p) => p.children === text).length > 0;

test('a failed load shows the error copy, not the empty copy', async () => {
  list.mockRejectedValue(new Error('Network request failed'));
  const tree = await renderList();
  expect(hasText(tree, 'We hit a snag loading this. Please try again.')).toBe(true);
  expect(hasText(tree, 'No saved meals yet')).toBe(false);
});

test('an empty list with no error shows the empty copy', async () => {
  list.mockResolvedValue([]);
  const tree = await renderList();
  expect(hasText(tree, 'No saved meals yet')).toBe(true);
  expect(hasText(tree, 'We hit a snag loading this. Please try again.')).toBe(false);
});

const BOWL: SavedMeal = {
  id: 'meal-1',
  user_id: 'user-1',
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

test('each Log now button is named for its own meal', async () => {
  list.mockResolvedValue([BOWL, { ...BOWL, id: 'meal-2', name: 'Wrap' }]);
  const tree = await renderList();
  const labels = findAll(tree, (p) => p.title === en.savedMeals.logNow).map((n) => n.props.accessibilityLabel);
  expect(labels).toEqual(['Log Bowl', 'Log Wrap']);
});

const pressLog = (tree: Tree) =>
  settle(findAll(tree, (p) => p.title === en.savedMeals.logNow)[0].props.onPress as () => void);

test('a failed refresh on return keeps the meals under a notice, and Try again reads again', async () => {
  list.mockResolvedValueOnce([BOWL]).mockRejectedValueOnce(new Error('Network request failed'));
  const tree = await renderList();
  expect(hasText(tree, en.errorState.message)).toBe(false);

  await setFocused(false);
  await setFocused(true);
  expect(hasText(tree, 'Bowl')).toBe(true);
  expect(hasText(tree, en.errorState.message)).toBe(true);

  list.mockResolvedValueOnce([BOWL]);
  const retry = findAll(tree, (p) => p.accessibilityLabel === en.common.tryAgain && typeof p.onPress === 'function')[0];
  await settle(retry.props.onPress as () => void);
  expect(list).toHaveBeenCalledTimes(3);
  expect(hasText(tree, en.errorState.message)).toBe(false);
});

test('a logged meal reads its day again, so the food log shows the new entries', async () => {
  list.mockResolvedValue([BOWL]);
  log.mockResolvedValueOnce({ entries_created: 0 });
  const tree = await renderList();
  await pressLog(tree);
  expect(dayRows).toHaveBeenCalledWith({ date: selectedFoodDate() });
});

test('a failed log reads nothing again', async () => {
  list.mockResolvedValue([BOWL]);
  log.mockRejectedValueOnce(new Error('Network request failed'));
  const tree = await renderList();
  await pressLog(tree);
  expect(dayRows).not.toHaveBeenCalled();
});

// Each item is logged as its own entry, so each is held to the per-entry bound.
const withItemCalories = (calories: number): SavedMeal => ({
  ...BOWL,
  items: [
    { food_name: 'Oats', quantity_g: 80, calories: 300, protein: 10, carbs: 54, fat: 6, fibre: 8 },
    { food_name: 'Feast', quantity_g: 500, calories, protein: 0, carbs: 0, fat: 0, fibre: 0 },
  ],
});

test('an item over the per-entry bound: nothing is sent and the reason is shown', async () => {
  list.mockResolvedValue([withItemCalories(20001)]);
  const tree = await renderList();
  await pressLog(tree);
  expect(log).not.toHaveBeenCalled();
  expect(useToastStore.getState().current).toMatchObject({ message: en.labelScan.amountTooLarge, tone: 'error' });
  expect(list).toHaveBeenCalledTimes(1);
  expect(hasText(tree, 'Bowl')).toBe(true);
});

test('an item exactly at the bound: the meal is logged as before', async () => {
  let answer: (result: { entries_created: number }) => void = () => {};
  log.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
  list.mockResolvedValue([withItemCalories(20000)]);
  const tree = await renderList();
  await pressLog(tree);
  expect(log).toHaveBeenCalledWith(BOWL.id, expect.any(String), expect.any(String));
  expect(useToastStore.getState().current).toBeNull();

  await settle(() => answer({ entries_created: 2 }));
  expect(useToastStore.getState().current).toMatchObject({
    message: en.savedMeals.logged.replace('{{name}}', BOWL.name),
    tone: 'success',
  });
});

describe.each([
  ['another screen opens over the list', () => setFocused(false)],
  ['the list is closed', () => settle(unmountAll)],
])('%s', (_label, leave) => {
  test.each([
    ['success', () => log.mockResolvedValueOnce({ created: 1 })],
    ['error', () => log.mockRejectedValueOnce(new Error('Network request failed'))],
  ])("the list's %s toast goes", async (tone, answer) => {
    list.mockResolvedValue([BOWL]);
    answer();
    const tree = await renderList();
    await pressLog(tree);
    expect(useToastStore.getState().current).toMatchObject({ tone });

    await leave();
    expect(useToastStore.getState().current).toBeNull();
  });

  test('a toast of another part of the app stays', async () => {
    list.mockResolvedValue([BOWL]);
    log.mockResolvedValueOnce({ created: 1 });
    const tree = await renderList();
    await pressLog(tree);
    useToastStore.getState().show({ message: 'Other' });

    await leave();
    expect(useToastStore.getState().current).toMatchObject({ message: 'Other' });
  });
});

test('a focus read answered after the read that follows a log does not bring back the older list', async () => {
  const WRAP: SavedMeal = { ...BOWL, id: 'meal-2', name: 'Wrap' };
  const held: ((meals: SavedMeal[]) => void)[] = [];
  list.mockResolvedValueOnce([BOWL]).mockImplementation(() => new Promise((resolve) => held.push(resolve)));
  log.mockResolvedValueOnce({ entries_created: 1 });
  const tree = await renderList();

  await setFocused(false);
  await setFocused(true);
  await pressLog(tree);
  expect(held).toHaveLength(2);

  const [focusRead, afterLogRead] = held;
  await settle(() => afterLogRead([BOWL, WRAP]));
  await settle(() => focusRead([BOWL]));
  expect(hasText(tree, 'Wrap')).toBe(true);
});
