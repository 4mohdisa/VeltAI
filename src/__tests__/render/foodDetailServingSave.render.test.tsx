// PHASE4_ROWS.md row 31, round 1628: a serving change on the food detail sheet (src/app/food/detail.tsx)
// saves the figures the sheet shows. Awkward numbers put kcal and macros on a .5 boundary, so the
// expected values pin the current rounding; the property helper (helpers/servingRescale.ts) must agree.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import FoodDetailScreen from '@/app/food/detail';
import { useFoodStore } from '@/lib/data/foodStore';
import { openFoodDetail, type DetailItem } from '@/lib/food/detailSubject';
import { rescale } from '../helpers/servingRescale';
import { act, allText, buttonWithTitle, findAll, renderScreen } from './helpers';

const mockLogMeal = jest.fn();
const mockEditSavedFood = jest.fn();
jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  logMeal: (...args: unknown[]) => mockLogMeal(...args),
  editSavedFood: (...args: unknown[]) => mockEditSavedFood(...args),
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};
type Tree = ReturnType<typeof renderScreen>;
const renderSheet = (): Tree =>
  renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <FoodDetailScreen />
    </SafeAreaProvider>,
  );

/** The serving presets, found by the grams they hold now. */
const pickServing = (tree: Tree, from: number, to: number) =>
  act(() =>
    findAll(tree, (p) => Array.isArray(p.options) && p.value === String(from) && typeof p.onChange === 'function')[0]
      .props.onChange(String(to)),
  );

beforeEach(() => {
  mockLogMeal.mockClear();
  mockEditSavedFood.mockClear();
});

test('a logged row saves the rescaled serving as shown, fibre included', () => {
  const row: DetailItem = { id: 'it_stew', name: 'Stew', quantityG: 150, calories: 333, protein: 12.3, carbs: 45.7, fat: 9.1, fibre: 3.7 };
  const s = useFoodStore.getState();
  s.setDayMeals(s.selectedDate, [
    { id: 'm1', slot: 'Dinner', time: '19:00', method: 'manual', calories: 333, protein: 12.3, carbs: 45.7, fat: 9.1, items: [row] },
  ]);
  openFoodDetail({ mode: 'logged', item: row, slot: 'Dinner' });
  const want = { quantityG: 225, calories: 500, protein: 18.5, carbs: 68.6, fat: 13.7, fibre: 5.6 };
  expect(rescale(row, 225)).toMatchObject(want);

  const tree = renderSheet();
  pickServing(tree, 150, 225);
  const shown = allText(tree);
  for (const grams of [want.protein, want.carbs, want.fat, want.fibre]) expect(shown).toContain(`"${grams} g"`);
  act(() => buttonWithTitle(tree, 'Save changes')!.props.onPress());

  expect(useFoodStore.getState().meals[0].items[0]).toMatchObject(want);
});

test("a saved dish's Save changes writes the rescaled serving", () => {
  const dish: DetailItem = { id: 'sf_curry', name: 'Curry', quantityG: 180, calories: 257, protein: 9.3, carbs: 31.7, fat: 11.9, fibre: 4.4 };
  openFoodDetail({ mode: 'saved', item: dish });
  const want = { quantityG: 270, calories: 386, protein: 14, carbs: 47.6, fat: 17.9, fibre: 6.6 };
  expect(rescale(dish, 270)).toMatchObject(want);

  const tree = renderSheet();
  pickServing(tree, 180, 270);
  act(() => buttonWithTitle(tree, 'Save changes')!.props.onPress());

  const { quantityG: servingG, ...figures } = want;
  expect(mockEditSavedFood).toHaveBeenCalledWith('sf_curry', { name: 'Curry', servingG, ...figures });
});

test('a figure the source does not know shows a dash and logs as 0', () => {
  openFoodDetail({ mode: 'search', name: 'Tea', kcalPer100: 40, proteinPer100: null, carbsPer100: 7.5, fatPer100: 0.4, slot: 'Lunch' });

  const tree = renderSheet();
  pickServing(tree, 100, 150);
  const proteinTile = findAll(tree, (p) => p.accessibilityLabel === 'Protein, tap to type' && typeof p.onPress === 'function')[0];
  expect(proteinTile.findAll((n) => n.props.variant === 'statSmall')[0].props.children).toBe('–');
  act(() => buttonWithTitle(tree, 'Add to lunch')!.props.onPress());

  expect(mockLogMeal).toHaveBeenCalledWith('Lunch', expect.objectContaining({ quantityG: 150, calories: 60, protein: 0, carbs: 11.3, fat: 0.6 }), 'manual');
});
