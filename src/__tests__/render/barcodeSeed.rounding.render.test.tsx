// Round 1595: the barcode sheet's first serving, seeded from the product's per 100 g figures.
// kcal is rounded once to a whole number; protein, carbs, fat and fibre once to 1 decimal place
// on save. The figures sit on rounding edges (22.5 g protein at 6 g is exactly 1.35 g), where
// scaling by grams / 100 first would round down instead. An unknown fibre is left out, not 0 g.
// Mounts the real sheet in barcode mode with the lookup and logMeal mocked (no network), as
// barcodeDetailSlot.render.test.tsx does.
import FoodDetailScreen from '@/app/food/detail';
import { logMeal, lookupBarcodeResult } from '@/lib/data';
import type { BarcodeProduct } from '@/lib/food/barcode';
import { openFoodDetail, useDetailSubject } from '@/lib/food/detailSubject';
import i18n from '@/lib/i18n';
import { mealSlotName } from '@/lib/mealSlotName';
import { act, buttonWithTitle, renderScreen } from './helpers';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
}));
jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  lookupBarcodeResult: jest.fn(),
  logMeal: jest.fn(),
}));
jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null, SkeletonList: () => null }));

const SIX_GRAMS: BarcodeProduct = {
  name: 'Seed Bar',
  kcalPer100: 7.5,
  proteinPer100: 22.5,
  carbsPer100: 77.5,
  fatPer100: 2.5,
  fibrePer100: 5,
  servingOptions: [6, 100],
};
const THREE_GRAMS: BarcodeProduct = {
  name: 'Whey Scoop',
  kcalPer100: 155,
  proteinPer100: 45,
  carbsPer100: 0,
  fatPer100: 0,
  fibrePer100: null,
  servingOptions: [3, 100],
};

beforeEach(() => {
  jest.mocked(logMeal).mockClear();
  useDetailSubject.getState().clearDetail();
});

/** Opens the product on the sheet, logs its first serving to dinner and returns what was logged. */
async function logFirstServing(product: BarcodeProduct) {
  jest.mocked(lookupBarcodeResult).mockResolvedValue({ status: 'found', product });
  openFoodDetail({ mode: 'barcode', code: '9300605000000', slot: 'Dinner' });
  const tree = renderScreen(<FoodDetailScreen />);
  await act(async () => new Promise((r) => setImmediate(r)));
  const cta = buttonWithTitle(tree, i18n.t('addMenu.addToSlot', { slot: mealSlotName(i18n.t, 'Dinner').toLowerCase() }));
  act(() => (cta!.props.onPress as () => void)());
  return jest.mocked(logMeal).mock.calls[0][1];
}

test('a 6 g serving logs kcal rounded once and every macro to 1 decimal place, half up', async () => {
  expect(await logFirstServing(SIX_GRAMS)).toEqual({
    name: 'Seed Bar',
    quantityG: 6,
    calories: 0,
    protein: 1.4,
    carbs: 4.7,
    fat: 0.2,
    fibre: 0.3,
  });
});

test('a 3 g serving with no fibre figure logs no fibre', async () => {
  expect(await logFirstServing(THREE_GRAMS)).toEqual({
    name: 'Whey Scoop',
    quantityG: 3,
    calories: 5,
    protein: 1.4,
    carbs: 0,
    fat: 0,
  });
});
