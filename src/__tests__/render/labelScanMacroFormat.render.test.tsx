// Label scan review (src/app/food/label-scan.tsx): the macro totals carry the
// thousands separator, and the servings count in the stepper and the total line
// uses the app language's decimal mark (1,5 in fr). Same harness as
// labelScanTotalKcalFormat.render.test.tsx.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import LabelScanScreen from '@/app/food/label-scan';
import i18n from '@/lib/i18n';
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

async function openReview() {
  mockTakePicture.mockResolvedValue({ base64: 'b64' });
  mockScanLabel.mockResolvedValue({
    food_name: 'Bulk protein',
    serving_size_g: 100,
    calories_per_100g: 400,
    protein_per_100g: 1250,
    carbs_per_100g: 20,
    fat_per_100g: 10,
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

afterEach(async () => {
  await act(async () => {
    await i18n.changeLanguage('en');
  });
});

test('a macro total over 999 g carries the thousands separator', async () => {
  const text = allText(await openReview());
  expect(text).toContain('1,250g protein');
  expect(text).not.toContain('1250g protein');
});

test('the servings count uses the app language decimal mark', async () => {
  const tree = await openReview();
  await act(async () => {
    await i18n.changeLanguage('fr');
  });
  const stepper = findAll(tree, (p) => typeof p.formatValue === 'function' && typeof p.onChange === 'function' && p.step === 0.5)[0];
  act(() => (stepper.props.onChange as (v: number) => void)(1.5));
  const text = allText(tree);
  expect(text).toContain('Total (1,5 × portion)');
  expect(text).toContain('"1,5"');
  expect(text).not.toContain('"1.5"');
});
