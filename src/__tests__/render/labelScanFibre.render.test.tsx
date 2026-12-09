// Hunt round 1474: the label scan review (src/app/food/label-scan.tsx) sent the label's
// fibre to the server but left it off the row it puts in the day, so the day's fibre total
// missed it until the next read, and a queued save until it synced. The row now carries
// the same fibre as the write; a blank fibre stays unknown on both. Round 474: a reply with
// no fibre_per_100g prefills a blank fibre field, not "NaN", and still saves.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import LabelScanScreen from '@/app/food/label-scan';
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

const settle = () =>
  act(async () => {
    await new Promise((r) => setImmediate(r));
  });

async function openReview() {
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

const pressSave = (tree: Awaited<ReturnType<typeof openReview>>) =>
  (findAll(tree, (p) => p.title === 'Save to food log')[0].props.onPress as () => void)();

beforeEach(() => {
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
  mockSaveFoodLog.mockReset();
  mockSaveFoodLog.mockResolvedValue(null);
});

const typeFibre = (tree: Awaited<ReturnType<typeof openReview>>, text: string) =>
  act(() => {
    const [field] = findAll(tree, (p) => p.label === en.labelScan.fibre && typeof p.onChangeText === 'function');
    (field.props.onChangeText as (v: string) => void)(text);
  });

test('the row put in the day carries the fibre the write sends', async () => {
  const tree = await openReview();
  act(() => pressSave(tree));
  await settle();
  const [, item, body] = mockSaveFoodLog.mock.calls[0];
  expect(body.fibre).toBe(10);
  expect(item.fibre).toBe(10);
});

test('a blank fibre stays unknown on the row and the write', async () => {
  const tree = await openReview();
  typeFibre(tree, '');
  act(() => pressSave(tree));
  await settle();
  const [, item, body] = mockSaveFoodLog.mock.calls[0];
  expect(body.fibre).toBeUndefined();
  expect('fibre' in item).toBe(false);
});

test.each([undefined, null])('a reply with fibre_per_100g %p shows a blank fibre field, no NaN, and saves without fibre', async (fibre) => {
  mockScanLabel.mockResolvedValue({
    food_name: 'Rolled Oats',
    serving_size_g: 100,
    calories_per_100g: 370,
    protein_per_100g: 13,
    carbs_per_100g: 60,
    fat_per_100g: 7,
    fibre_per_100g: fibre,
    confidence: 90,
  });
  const tree = await openReview();
  const [field] = findAll(tree, (p) => p.label === en.labelScan.fibre && typeof p.onChangeText === 'function');
  expect(field.props.value).toBe('');
  expect(allText(tree)).not.toContain('NaN');
  expect(findAll(tree, (p) => p.value === 'NaN')).toHaveLength(0);
  act(() => pressSave(tree));
  await settle();
  const [, item, body] = mockSaveFoodLog.mock.calls[0];
  expect(body).toMatchObject({ calories: 370, protein: 13, carbs: 60, fat: 7 });
  expect(body.fibre).toBeUndefined();
  expect('fibre' in item).toBe(false);
});
