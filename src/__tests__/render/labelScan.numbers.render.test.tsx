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

async function openReview() {
  mockTakePicture.mockResolvedValue({ base64: 'b64' });
  mockScanLabel.mockResolvedValue({
    food_name: 'Rolled Oats',
    serving_size_g: 100,
    calories_per_100g: 370,
    protein_per_100g: 13,
    carbs_per_100g: 60,
    fat_per_100g: 7,
    fibre_per_100g: 10,
    confidence: 90,
  });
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

async function typeAndSave(typed: Record<string, string>, servings = 1) {
  const tree = await openReview();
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
