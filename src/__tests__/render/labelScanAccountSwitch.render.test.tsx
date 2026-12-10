// Label scan (src/app/food/label-scan.tsx): what one account read off a label or typed on
// the review belongs to that account. When another account signs in, or the user signs
// out, the screen starts again, so nothing typed can be saved to the next account. Real
// screen and queue; the camera, the label read and the save are mocked.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import LabelScanScreen from '@/app/food/label-scan';
import en from '@/lib/i18n/locales/en.json';
import { closeQueueSession, setQueueAccount } from '@/lib/offline/queue';
import { act, findAll, renderScreen, unmountAll } from './helpers';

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

jest.mock('@/lib/storage/secureStore', () => ({
  ...jest.requireActual('@/lib/storage/secureStore'),
  setItem: jest.fn().mockResolvedValue(true),
}));

jest.mock('@/lib/ai/consent', () => ({
  hasAiConsent: jest.fn(() => Promise.resolve(true)),
}));

const mockTakePicture = jest.fn();
jest.mock('expo-camera', () =>
  jest.requireActual<typeof import('./cameraMock')>('./cameraMock').cameraMock(() => mockTakePicture),
);

type Tree = ReturnType<typeof renderScreen>;

const copy = en.labelScan;
const FIGURES = [copy.caloriesPerServing, copy.protein, copy.carbs, copy.fat, copy.fibre];
const TYPED = '77';
const LEAVING: [string, () => Promise<void>][] = [
  ['another account signs in', () => setQueueAccount('user-b')],
  ['the user signs out', closeQueueSession],
];

const settleAfter = (step: () => unknown) =>
  act(async () => {
    await step();
    await new Promise((r) => setImmediate(r));
  });

const field = (tree: Tree, label: string) =>
  findAll(tree, (p) => p.accessibilityLabel === label && typeof p.onChangeText === 'function')[0];
const capture = async (tree: Tree) => {
  await settleAfter(() => (findAll(tree, (p) => p.accessibilityLabel === copy.captureLabel)[0].props.onPress as () => void)());
  await settleAfter(() => undefined);
};

beforeEach(async () => {
  mockTakePicture.mockReset().mockResolvedValue({ base64: 'b64' });
  mockScanLabel.mockReset();
  mockSaveFoodLog.mockReset();
  await setQueueAccount('user-a');
});

afterEach(unmountAll);

test.each(LEAVING)('when %s, the figures typed on the review are gone and none can be saved', async (_, leave) => {
  mockScanLabel.mockResolvedValueOnce({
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
  await capture(tree);
  for (const label of FIGURES) act(() => (field(tree, label).props.onChangeText as (v: string) => void)(TYPED));
  expect(FIGURES.map((label) => field(tree, label).props.value)).toEqual(FIGURES.map(() => TYPED));

  await settleAfter(leave);

  expect(FIGURES.filter((label) => field(tree, label) !== undefined)).toEqual([]);
  expect(findAll(tree, (p) => p.title === copy.saveButton).length).toBe(0);

  mockScanLabel.mockRejectedValueOnce(new Error('offline'));
  await capture(tree);
  expect(FIGURES.map((label) => field(tree, label).props.value)).toEqual(FIGURES.map(() => ''));
  expect(field(tree, copy.foodName).props.value).toBe('');
  expect(mockSaveFoodLog).not.toHaveBeenCalled();
});
