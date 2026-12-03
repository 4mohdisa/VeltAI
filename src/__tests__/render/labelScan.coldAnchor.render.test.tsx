// Label scan (src/app/food/label-scan.tsx) opened cold from a link has no tab under it
// to move the day on at midnight. Left open across midnight, Save logs to the new day;
// a past day the user chose on the Food tab stays chosen. The clock is fixed as in
// recipesList.coldAnchor.render.test.tsx; the camera, scan and save are mocked as in
// labelScan.numbers.render.test.tsx.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import LabelScanScreen from '@/app/food/label-scan';
import { useFoodStore } from '@/lib/data/foodStore';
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

const settle = () =>
  act(async () => {
    await new Promise((r) => setImmediate(r));
  });

/** Opens the screen, scans a label, moves the clock past midnight, saves and returns the day sent. */
async function dayLoggedAfterMidnight() {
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
  jest.setSystemTime(new Date(2026, 8, 14, 0, 10, 0));
  await act(async () => {
    (findAll(tree, (p) => p.title === 'Save to food log')[0].props.onPress as () => void)();
    await new Promise((r) => setImmediate(r));
  });
  return (mockSaveFoodLog.mock.calls[0][2] as { date: string }).date;
}

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 8, 13, 23, 50, 0), doNotFake: ['setImmediate'] });
  useFoodStore.getState().reset();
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
  mockSaveFoodLog.mockReset().mockResolvedValue({ id: 'row-1' });
});

afterEach(() => jest.useRealTimers());

test('opened on today and left open past midnight, Save logs to the new day', async () => {
  expect(await dayLoggedAfterMidnight()).toBe('2026-09-14');
});

test('a past day chosen on the Food tab stays the day logged to', async () => {
  useFoodStore.getState().setSelectedDate('2026-09-10');
  expect(await dayLoggedAfterMidnight()).toBe('2026-09-10');
});
