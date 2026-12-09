// DESIGN_INTENT.md Fix list 1, Search path: a food found from a meal's
// "Add to dinner" is logged to dinner, not to the meal the clock suggests.
// Mounts the real Food tab (the foodTab.emptyStates pattern) with the log,
// the search and logMeal mocked; the clock is fixed at 8 am, a breakfast hour.
import { TextInput } from 'react-native';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';

import FoodLogScreen from '@/app/(tabs)/food';
import CustomFoodScreen from '@/app/food/custom-food';
import FoodDetailScreen from '@/app/food/detail';
import { logMeal } from '@/lib/data';
import { useFoodStore } from '@/lib/data/foodStore';
import type { FoodSearchHit } from '@/lib/data/mappers';
import { openFoodDetail, useDetailSubject } from '@/lib/food/detailSubject';
import i18n from '@/lib/i18n';
import en from '@/lib/i18n/locales/en.json';
import { mealSlotName } from '@/lib/mealSlotName';
import type { MealSlot } from '@/lib/mock/data';
import { act, allText, buttonWithTitle, findAll, renderScreen } from './helpers';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), setParams: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: jest.fn(),
  useFocusEffect: (cb: () => void) => jest.requireActual('react').useEffect(cb, [cb]),
}));
jest.mock('@/lib/design/reduceMotion', () => ({ useReduceMotion: jest.fn(() => true) }));
jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null, SkeletonList: () => null }));
const OATS: FoodSearchHit = { name: 'Rolled oats', kcalPer100: 380, protein: 13, carbs: 60, fat: 7 };
let mockHit = OATS;
jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  useFoodLog: () => ({ data: [], isLoading: false, error: null, refetch: jest.fn() }),
  useFoodSearch: () => ({
    results: [mockHit],
    isLoading: false,
    error: null,
    refetch: jest.fn(),
  }),
  logMeal: jest.fn(),
}));
jest.mock('@/lib/food/detailSubject', () => ({
  ...jest.requireActual('@/lib/food/detailSubject'),
  openFoodDetail: jest.fn(),
}));
jest.mock('@/lib/data/aiBrain', () => ({
  useInsights: () => ({ insights: [], anomalies: [], loading: false, isError: false, dismiss: jest.fn() }),
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
// Only Date is faked, so the render and its async flushes run on real timers.
const BREAKFAST_HOUR = new Date(2026, 10, 27, 8, 0, 0);

beforeAll(() => {
  jest.useFakeTimers({
    now: BREAKFAST_HOUR,
    doNotFake: ['nextTick', 'setImmediate', 'clearImmediate', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'queueMicrotask', 'requestAnimationFrame', 'cancelAnimationFrame', 'requestIdleCallback', 'cancelIdleCallback', 'performance', 'hrtime'],
  });
});
afterAll(() => {
  jest.useRealTimers();
});

beforeEach(() => {
  jest.clearAllMocks();
  mockHit = OATS;
  useFoodStore.getState().reset();
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn(() =>
    Promise.resolve({ ok: true, status: 200, json: async () => ({ data: [], error: null }) }),
  );
});

/** The Food tab as reached from the Add sheet's "Search foods", then "oats" typed in. */
async function search(params: { slot?: string }) {
  jest.mocked(useLocalSearchParams).mockReturnValue(params);
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <FoodLogScreen />
    </SafeAreaProvider>,
  );
  const field = tree.root.findAll((n) => n.type === TextInput && n.props.placeholder === en.foodLog.searchPlaceholder)[0];
  await act(async () => {
    field.props.onChangeText('oats');
    await new Promise((r) => setImmediate(r));
  });
  return { tree, field };
}

type Tree = Awaited<ReturnType<typeof search>>['tree'];

/** The result row's one-tap "+", labelled with the meal it adds to. */
const addTo = (tree: Tree, slot: MealSlot) =>
  findAll(tree, (p) => p.accessibilityLabel === i18n.t('foodLog.addToMeal', { slot: mealSlotName(i18n.t, slot) }) && typeof p.onPress === 'function')[0];

const loggedSlot = () => jest.mocked(logMeal).mock.calls[0][0];

test('a food added from "Add to dinner" is logged to dinner', async () => {
  const { tree } = await search({ slot: 'Dinner' });
  act(() => (addTo(tree, 'Dinner').props.onPress as () => void)());
  expect(loggedSlot()).toBe('Dinner');
});

test('with no meal chosen, the food goes to the meal for the time of day', async () => {
  const { tree } = await search({});
  act(() => (addTo(tree, 'Breakfast').props.onPress as () => void)());
  expect(loggedSlot()).toBe('Breakfast');
});

test('Add custom food below the results keeps the chosen meal', async () => {
  const { tree } = await search({ slot: 'Dinner' });
  const addCustom = findAll(tree, (p) => p.accessibilityLabel === en.foodLog.addCustomFood && typeof p.onPress === 'function')[0];
  act(() => (addCustom.props.onPress as () => void)());
  expect(router.push).toHaveBeenCalledWith({ pathname: '/food/custom-food', params: { slot: 'Dinner' } });
});

test('a custom food logged to the chosen meal clears it, so the next add goes to the meal for now', async () => {
  // Dropping the meal is the only setParams here; the params follow it, as expo-router's do.
  jest.mocked(router.setParams).mockImplementationOnce(() => jest.mocked(useLocalSearchParams).mockReturnValue({}));
  const { tree } = await search({ slot: 'Dinner' });

  const form = renderScreen(<CustomFoodScreen />);
  const field = (label: string) => findAll(form, (p) => p.label === label)[0];
  act(() => {
    (field(en.food.nameField).props.onChangeText as (v: string) => void)('Rice Bowl');
    (field(en.customFood.caloriesLabel).props.onChangeText as (v: string) => void)('500');
    (field(en.labelScan.protein).props.onChangeText as (v: string) => void)('0');
    (field(en.labelScan.carbs).props.onChangeText as (v: string) => void)('0');
    (field(en.labelScan.fat).props.onChangeText as (v: string) => void)('0');
  });
  act(() => (buttonWithTitle(form, en.customFood.saveButton)!.props.onPress as () => void)());
  expect(loggedSlot()).toBe('Dinner');
  expect(router.setParams).toHaveBeenCalledWith({ slot: undefined });

  act(() =>
    tree.update(
      <SafeAreaProvider initialMetrics={METRICS}>
        <FoodLogScreen />
      </SafeAreaProvider>,
    ),
  );
  act(() => (addTo(tree, 'Breakfast').props.onPress as () => void)());
  expect(jest.mocked(logMeal).mock.calls[1][0]).toBe('Breakfast');
});

/** Press the result row: the outermost pressable holding the food's name. */
function openResult(tree: Tree) {
  const row = findAll(tree, (p) => typeof p.onPress === 'function').find(
    (n) => n.findAll((c) => c.props.children === 'Rolled oats').length > 0,
  );
  act(() => (row!.props.onPress as () => void)());
}

/** The detail sheet on whatever the Food tab opened it with. */
function renderOpenedSheet() {
  useDetailSubject.getState().openDetail(jest.mocked(openFoodDetail).mock.calls[0][0]);
  return renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <FoodDetailScreen />
    </SafeAreaProvider>,
  );
}

/** The sheet's tile for a macro, as text: its name, the figure and the unit. */
const tileText = (tree: Tree, label: string) =>
  findAll(tree, (p) => p.accessibilityLabel === i18n.t('food.tileEditLabel', { label }) && typeof p.onPress === 'function')[0]
    .findAll((n) => typeof n.type === 'string' && typeof n.props.children === 'string')
    .map((n) => n.props.children as string);

test('opening the result keeps the chosen meal for the detail sheet', async () => {
  const { tree } = await search({ slot: 'Dinner' });
  openResult(tree);
  expect(openFoodDetail).toHaveBeenCalledWith(expect.objectContaining({ mode: 'search', slot: 'Dinner' }));
});

test('clearing the search drops the chosen meal', async () => {
  const { field } = await search({ slot: 'Dinner' });
  act(() => field.props.onChangeText(''));
  expect(router.setParams).toHaveBeenCalledWith({ slot: undefined });
});

test('a log from the detail sheet drops the chosen meal', async () => {
  await search({ slot: 'Dinner' });
  act(() => useDetailSubject.getState().finishDetail());
  expect(router.setParams).toHaveBeenCalledWith({ slot: undefined });
});

test('a log from the detail sheet with no meal chosen changes no params', async () => {
  await search({});
  act(() => useDetailSubject.getState().finishDetail());
  expect(router.setParams).not.toHaveBeenCalled();
});

test('an unknown figure reaches the sheet as null and shows an en dash, not 0', async () => {
  mockHit = {
    ...OATS,
    kcalPer100: 0,
    protein: 0,
    per100: { calories: null, protein: null, carbs: 60, fat: 7 },
  };
  const { tree } = await search({});
  openResult(tree);
  expect(openFoodDetail).toHaveBeenCalledWith(
    expect.objectContaining({ kcalPer100: null, proteinPer100: null, carbsPer100: 60, fatPer100: 7 }),
  );

  const sheet = renderOpenedSheet();
  expect(tileText(sheet, en.nutrition.protein)).toEqual([en.nutrition.protein, '–', en.food.gramsUnit]);
  expect(tileText(sheet, en.nutrition.carbs)).toEqual([en.nutrition.carbs, '60', en.food.gramsUnit]);
  expect(allText(sheet)).toContain(i18n.t('foodLog.per100', { value: '–' }));
});

test('known figures reach the sheet and show their numbers, a measured 0 included', async () => {
  mockHit = { ...OATS, fat: 0, per100: { calories: 380, protein: 13, carbs: 60, fat: 0 } };
  const { tree } = await search({});
  openResult(tree);

  const sheet = renderOpenedSheet();
  expect(tileText(sheet, en.nutrition.protein)).toEqual([en.nutrition.protein, '13', en.food.gramsUnit]);
  expect(tileText(sheet, en.nutrition.fat)).toEqual([en.nutrition.fat, '0', en.food.gramsUnit]);
  expect(allText(sheet)).toContain(i18n.t('foodLog.per100', { value: '380 kcal' }));
  expect(allText(sheet)).not.toContain('–');
});

test('a result without per100 keeps its own figures', async () => {
  const { tree } = await search({});
  openResult(tree);
  expect(openFoodDetail).toHaveBeenCalledWith(
    expect.objectContaining({ kcalPer100: 380, proteinPer100: 13, carbsPer100: 60, fatPer100: 7 }),
  );
});
