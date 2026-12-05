// Label scan capture (src/app/food/label-scan.tsx): two quick presses of the capture button,
// before the reading screen shows, send the label to the AI once. Same harness as
// labelScan.doublePress.render.test.tsx.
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

test('two quick presses of the capture button send one scan', async () => {
  mockTakePicture.mockResolvedValue({ base64: 'b64' });
  mockScanLabel.mockReturnValue(new Promise(() => {}));
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <LabelScanScreen />
    </SafeAreaProvider>,
  );
  const capture = findAll(tree, (p) => p.accessibilityLabel === 'Capture label')[0].props.onPress as () => void;

  act(() => {
    capture();
    capture();
  });
  await settle();
  await settle();

  expect(mockTakePicture).toHaveBeenCalledTimes(1);
  expect(mockScanLabel).toHaveBeenCalledTimes(1);
});
