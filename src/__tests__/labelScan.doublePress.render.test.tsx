// Label scan review (src/app/food/label-scan.tsx): two presses of Save before the first
// write settles save one entry, and a save that fails lets the next press save again.
// Same harness as render/labelScan.numbers.render.test.tsx.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import LabelScanScreen from '@/app/food/label-scan';
import { act, findAll, renderScreen } from './render/helpers';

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
  jest.requireActual<typeof import('./render/cameraMock')>('./render/cameraMock').cameraMock(() => mockTakePicture),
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
});

test('two quick presses of Save save one entry', async () => {
  let answer: (row: { id: string }) => void = () => undefined;
  mockSaveFoodLog.mockReturnValue(new Promise((resolve) => (answer = resolve)));
  const tree = await openReview();

  await act(async () => {
    pressSave(tree);
    pressSave(tree);
  });
  await act(async () => answer({ id: 'row-1' }));
  await settle();

  expect(mockSaveFoodLog).toHaveBeenCalledTimes(1);
});

test('after a save that fails, the next press saves again', async () => {
  mockSaveFoodLog.mockRejectedValueOnce(new Error('400')).mockResolvedValue({ id: 'row-1' });
  const tree = await openReview();

  await act(async () => pressSave(tree));
  await settle();
  await act(async () => pressSave(tree));
  await settle();

  expect(mockSaveFoodLog).toHaveBeenCalledTimes(2);
});
