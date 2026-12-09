// Label scan review (src/app/food/label-scan.tsx), row 42: a blank calories,
// protein, carbs or fat is unknown, so it is never logged as 0. Save is off with
// a hint and the field shows a dash; a typed 0 saves. Round 472: the live total
// shows a dash for a blank figure, not 0, and fibre starts blank. Round 479: a figure
// the reply sends as null (not read) prefills blank, never 0. Same harness as
// labelScan.numbers.render.test.tsx.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import LabelScanScreen from '@/app/food/label-scan';
import { useToastStore } from '@/components/display/toastStore';
import type { ScanLabelResult } from '@/lib/api';
import en from '@/lib/i18n/locales/en.json';
import { act, allText, findAll, renderScreen } from './helpers';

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

const settle = async () => {
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
};

const field = (tree: ReturnType<typeof renderScreen>, label: string) =>
  findAll(tree, (p) => p.accessibilityLabel === label && typeof p.onChangeText === 'function')[0];

const OATS: Omit<ScanLabelResult, 'macro_source'> = {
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
const saveButton = (tree: ReturnType<typeof renderScreen>) => findAll(tree, (p) => p.title === 'Save to food log')[0];
const hintShown = (tree: ReturnType<typeof renderScreen>) =>
  findAll(tree, (p) => p.children === en.labelScan.figuresNeeded).length > 0;

beforeEach(() => {
  mockSaveFoodLog.mockReset().mockResolvedValue({ id: 'row-1' });
  useToastStore.getState().dismiss();
});

test.each([
  ['calories', 'Calories per serving'],
  ['protein', 'Protein (g)'],
  ['carbs', 'Carbs (g)'],
  ['fat', 'Fat (g)'],
])('a blank %s is not saved as 0: Save is off with a hint and a dash placeholder', async (_name, label) => {
  await typeAndSave({ [label]: '' });
  expect(mockSaveFoodLog).not.toHaveBeenCalled();
  const tree = await openReview();
  act(() => (field(tree, label).props.onChangeText as (v: string) => void)('  '));
  expect(saveButton(tree).props.disabled).toBe(true);
  expect(hintShown(tree)).toBe(true);
  expect(field(tree, label).props.placeholder).toBe('–');
});

test('a failed read opens a blank review that cannot save zeros nobody read', async () => {
  mockTakePicture.mockResolvedValue({ base64: 'b64' });
  mockScanLabel.mockRejectedValue(new Error('offline'));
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
  expect(field(tree, 'Calories per serving').props.value).toBe('');
  expect(saveButton(tree).props.disabled).toBe(true);
  await act(async () => {
    (saveButton(tree).props.onPress as () => void)();
    await new Promise((r) => setImmediate(r));
  });
  expect(mockSaveFoodLog).not.toHaveBeenCalled();
});

test('a typed 0 in calories, protein, carbs and fat saves as 0', async () => {
  await typeAndSave({ 'Calories per serving': '0', 'Protein (g)': '0', 'Carbs (g)': '0', 'Fat (g)': '0' });
  expect(mockSaveFoodLog).toHaveBeenCalledTimes(1);
  expect(savedBody()).toMatchObject({ calories: 0, protein: 0, carbs: 0, fat: 0 });
});

test('with every figure filled the hint is gone and Save is on', async () => {
  const tree = await openReview();
  expect(hintShown(tree)).toBe(false);
  expect(saveButton(tree).props.disabled).toBe(false);
});

test('the live total shows a dash, not 0, for a blank figure and keeps the filled ones', async () => {
  const tree = await openReview();
  act(() => (field(tree, 'Calories per serving').props.onChangeText as (v: string) => void)(''));
  act(() => (field(tree, 'Protein (g)').props.onChangeText as (v: string) => void)(' '));
  const text = allText(tree);
  expect(text).toContain('– kcal');
  expect(text).toContain('–g protein · 60g carbs · 7g fat');
  expect(text).not.toContain('0 kcal');
  expect(text).not.toContain('0g protein');
});

test('fibre starts blank with a dash placeholder, and a review nobody read saves no fibre', async () => {
  mockTakePicture.mockResolvedValue({ base64: 'b64' });
  mockScanLabel.mockRejectedValue(new Error('offline'));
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
  expect(field(tree, 'Fibre (g)').props.value).toBe('');
  expect(field(tree, 'Fibre (g)').props.placeholder).toBe('–');
  expect(allText(tree)).toContain('– kcal');
  for (const label of ['Calories per serving', 'Protein (g)', 'Carbs (g)', 'Fat (g)']) {
    act(() => (field(tree, label).props.onChangeText as (v: string) => void)('5'));
  }
  await act(async () => {
    (saveButton(tree).props.onPress as () => void)();
    await new Promise((r) => setImmediate(r));
  });
  expect(mockSaveFoodLog).toHaveBeenCalledTimes(1);
  expect('fibre' in savedBody() && savedBody().fibre !== undefined).toBe(false);
});

test('a reply with protein null (not read) prefills a blank protein, a dash in the total, and Save off', async () => {
  const tree = await openReview({ ...OATS, protein_per_100g: null });
  expect(field(tree, 'Protein (g)').props.value).toBe('');
  expect(field(tree, 'Calories per serving').props.value).toBe('370');
  expect(allText(tree)).toContain('–g protein · 60g carbs · 7g fat');
  expect(hintShown(tree)).toBe(true);
  expect(saveButton(tree).props.disabled).toBe(true);
  await act(async () => {
    (saveButton(tree).props.onPress as () => void)();
    await new Promise((r) => setImmediate(r));
  });
  expect(mockSaveFoodLog).not.toHaveBeenCalled();
});
