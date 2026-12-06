// Label scan review (src/app/food/label-scan.tsx), typed numbers: a negative or
// unreadable figure is refused and says why (round 1424; it used to save as 0),
// every number box caps its length, a lone point in fibre is unknown, not 0 g,
// and an entry over the server's bounds is never saved or queued. Same harness
// as labelScan.render.test.tsx.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import LabelScanScreen from '@/app/food/label-scan';
import { useToastStore } from '@/components/display/toastStore';
import en from '@/lib/i18n/locales/en.json';
import { act, findAll, renderScreen } from './helpers';

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const mockScanLabel = jest.fn();
jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  api: {
    ...jest.requireActual('@/lib/api').api,
    scan: { label: (...args: unknown[]) => mockScanLabel(...args) },
  },
}));

const mockSaveFoodLog = jest.fn();
jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  saveFoodLog: (...args: unknown[]) => mockSaveFoodLog(...args),
}));

jest.mock('@/components/display/LoadingSkeleton', () => ({
  Skeleton: () => null,
  SkeletonCard: () => null,
  SkeletonList: () => null,
}));

jest.mock('@/lib/ai/consent', () => ({
  hasAiConsent: jest.fn(() => Promise.resolve(true)),
}));

const mockTakePicture = jest.fn();
jest.mock('expo-camera', () =>
  jest.requireActual<typeof import('./cameraMock')>('./cameraMock').cameraMock(() => mockTakePicture),
);

const NUMBER_LABELS = ['Serving size', 'Calories per serving', 'Protein (g)', 'Carbs (g)', 'Fat (g)', 'Fibre (g)'];

const settle = async () => {
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
};

const field = (tree: ReturnType<typeof renderScreen>, label: string) =>
  findAll(tree, (p) => p.accessibilityLabel === label && typeof p.onChangeText === 'function')[0];

const OATS = {
  food_name: 'Rolled Oats',
  serving_size_g: 100,
  calories_per_100g: 370,
  protein_per_100g: 13,
  carbs_per_100g: 60,
  fat_per_100g: 7,
  fibre_per_100g: 10,
  confidence: 90,
};

async function openReview(label = OATS) {
  mockTakePicture.mockResolvedValue({ base64: 'b64' });
  mockScanLabel.mockResolvedValue(label);
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <LabelScanScreen />
    </SafeAreaProvider>,
  );
  act(() => {
    (findAll(tree, (p) => p.accessibilityLabel === 'Capture label')[0].props.onPress as () => void)();
  });
  await settle();
  await settle();
  return tree;
}

async function typeAndSave(typed: Record<string, string>, servings = 1, label = OATS) {
  const tree = await openReview(label);
  for (const [label, text] of Object.entries(typed)) {
    act(() => (field(tree, label).props.onChangeText as (v: string) => void)(text));
  }
  const stepper = findAll(tree, (p) => p.label === en.recipesList.servingsLabel && typeof p.onChange === 'function')[0];
  act(() => (stepper.props.onChange as (v: number) => void)(servings));
  await act(async () => {
    (findAll(tree, (p) => p.title === 'Save to food log')[0].props.onPress as () => void)();
    await new Promise((r) => setImmediate(r));
  });
}

const savedBody = () => mockSaveFoodLog.mock.calls[0][2] as Record<string, unknown>;

beforeEach(() => {
  mockSaveFoodLog.mockReset().mockResolvedValue({ id: 'row-1' });
  useToastStore.getState().dismiss();
});

test.each([
  ['a negative protein', { 'Protein (g)': '-5' }, en.labelScan.amountNegative],
  ['a negative fibre', { 'Fibre (g)': '-2' }, en.labelScan.amountNegative],
  ['an unreadable protein', { 'Protein (g)': '5g' }, en.labelScan.amountNotNumber],
  ['an unreadable calorie figure', { 'Calories per serving': 'abc' }, en.labelScan.amountNotNumber],
])('%s is not saved as 0, it is refused and says why', async (_name, typed, message) => {
  await typeAndSave(typed);
  expect(mockSaveFoodLog).not.toHaveBeenCalled();
  expect(useToastStore.getState().current).toMatchObject({ message, tone: 'error' });
});

// Round 1433: a blank, unreadable or zero serving size used to be logged as 100 g.
test.each(['', '  ', 'abc', '1e3', '0'])('serving size "%s" is not logged as 100 g, it is refused and says why', async (size) => {
  await typeAndSave({ 'Serving size': size });
  expect(mockSaveFoodLog).not.toHaveBeenCalled();
  expect(useToastStore.getState().current).toMatchObject({ message: en.labelScan.servingSizeNeeded, tone: 'error' });
});

test('a typed serving size is logged as typed', async () => {
  await typeAndSave({ 'Serving size': '45,5' }, 2);
  expect(savedBody().quantity).toBe(91);
});

test('a lone point in fibre is unknown, not 0 g', async () => {
  await typeAndSave({ 'Fibre (g)': '.' });
  expect(savedBody().fibre).toBeUndefined();
});

test('every number box caps its length', async () => {
  const tree = await openReview();
  expect(NUMBER_LABELS.map((l) => field(tree, l).props.maxLength)).toEqual(NUMBER_LABELS.map(() => 6));
});

test('an entry over the server bound is not saved or queued, and says why', async () => {
  await typeAndSave({ 'Calories per serving': '9999.9' }, 20);
  expect(mockSaveFoodLog).not.toHaveBeenCalled();
  expect(useToastStore.getState().current).toMatchObject({ message: en.labelScan.amountTooLarge, tone: 'error' });
});

test('an entry at the bound saves as before', async () => {
  await typeAndSave({ 'Calories per serving': '1000' }, 20);
  expect(savedBody().calories).toBe(20000);
});

// Round 1594 pin: a 6 g label serving read from per 100 g figures with rounding edges. kcal is
// 0.45 exact, rounded once to 0 (round 1642; it was rounded to 0.5 and then to 1); fibre is
// 0.15, rounded to 0.2. The figures are per
// serving and a typed serving size does not rescale them, so 3 g saves the same figures.
const SMALL_SERVING = {
  ...OATS,
  serving_size_g: 6,
  calories_per_100g: 7.5,
  protein_per_100g: 13,
  carbs_per_100g: 60,
  fat_per_100g: 7,
  fibre_per_100g: 2.5,
};

test.each([
  ['as read, 6 g', {}, 6],
  ['with the serving size edited to 3 g', { 'Serving size': '3' }, 3],
])('a 6 g label serving saved %s logs the rounded per serving figures', async (_name, typed, quantity) => {
  await typeAndSave(typed, 1, SMALL_SERVING);
  expect(savedBody()).toMatchObject({ quantity, unit: 'g', calories: 0, protein: 0.8, carbs: 3.6, fat: 0.4, fibre: 0.2 });
});

// Round 1642: per serving kcal is rounded once, from the exact figure. 100.9 kcal per 100 g at
// 50 g is 50.45 kcal, so 50; it used to be rounded to 50.5 first and prefilled as 51.
test('the prefilled kcal per serving is the exact figure rounded once', async () => {
  const label = { ...OATS, serving_size_g: 50, calories_per_100g: 100.9 };
  const tree = await openReview(label);
  expect(field(tree, 'Calories per serving').props.value).toBe('50');
  await typeAndSave({}, 1, label);
  expect(savedBody().calories).toBe(50);
});

// Round 1643: the review's total and the saved row carry the same kcal. 99 kcal per 100 g at a
// 45 g serving is 44.55 kcal, prefilled as 45; 1.5 servings is 67.5, shown as 68.
test('the kcal saved is the total the review shows', async () => {
  const label = { ...OATS, serving_size_g: 45, calories_per_100g: 99 };
  const tree = await openReview(label);
  const stepper = findAll(tree, (p) => p.label === en.recipesList.servingsLabel && typeof p.onChange === 'function')[0];
  act(() => (stepper.props.onChange as (v: number) => void)(1.5));
  expect(findAll(tree, (p) => [p.children].flat().join('') === '68 kcal').length).toBeGreaterThan(0);
  await typeAndSave({}, 1.5, label);
  expect(savedBody().calories).toBe(68);
});

// Round 1645 pin: the review's macro total is whole grams of what is saved. Per 100 g 6.6 g
// protein, 7 g fat and 10 g fibre at a 50 g serving prefill 3.3, 3.5 and 5 g; 1.5 servings is
// 4.95 g protein (shown 5), 45 g carbs, 5.25 g fat (shown 5) and 7.5 g fibre, saved unrounded.
test('the macros saved are the ones the review totals, which it shows in whole grams', async () => {
  const label = { ...OATS, serving_size_g: 50, protein_per_100g: 6.6 };
  const tree = await openReview(label);
  const stepper = findAll(tree, (p) => p.label === en.recipesList.servingsLabel && typeof p.onChange === 'function')[0];
  act(() => (stepper.props.onChange as (v: number) => void)(1.5));
  expect(findAll(tree, (p) => [p.children].flat().join('') === '5g protein · 45g carbs · 5g fat').length).toBeGreaterThan(0);
  await typeAndSave({}, 1.5, label);
  const { protein, carbs, fat, fibre } = savedBody();
  expect(protein).toBeCloseTo(4.95, 9);
  expect({ carbs, fat, fibre }).toEqual({ carbs: 45, fat: 5.25, fibre: 7.5 });
});
