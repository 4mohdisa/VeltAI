// Row 31, round 1542: a label photo is read by the server while the reading screen shows.
// Closed before the answer comes, the screen is gone: the answer shows no toast, opens no
// paywall and goes back nowhere, as for the barcode scan. Only the camera, the AI consent
// answer, the label read and the paywall prompt are mocked.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import LabelScanScreen from '@/app/food/label-scan';
import { useToastStore } from '@/components/display/toastStore';
import { ApiError } from '@/lib/api';
import { handleUpgradeRequired } from '@/lib/billing/upgradePrompt';
import { act, findAll, renderScreen } from './helpers';

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

let mockFailRead: (e: Error) => void = () => undefined;
jest.mock('@/lib/ai/consent', () => ({ hasAiConsent: jest.fn(() => Promise.resolve(true)) }));
jest.mock('expo-camera', () =>
  jest
    .requireActual<typeof import('./cameraMock')>('./cameraMock')
    .cameraMock(() => jest.fn(async () => ({ base64: 'aGVsbG8=' }))),
);
jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  api: { scan: { label: () => new Promise((_, reject) => (mockFailRead = reject)) } },
}));
jest.mock('@/lib/billing/upgradePrompt', () => ({
  ...jest.requireActual('@/lib/billing/upgradePrompt'),
  handleUpgradeRequired: jest.fn(),
}));

beforeEach(() => {
  useToastStore.getState().dismiss();
  jest.mocked(handleUpgradeRequired).mockClear();
});

test.each([
  ['a failed read', () => new Error('offline')],
  ['an out of scans refusal', () => new ApiError(402, 'out of scans', { upgradeRequired: true })],
])('%s answering after the screen closed does nothing', async (_, error) => {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <LabelScanScreen />
    </SafeAreaProvider>,
  );
  await act(async () => {
    (findAll(tree, (p) => p.accessibilityLabel === 'Capture label')[0].props.onPress as () => void)();
    await new Promise((r) => setImmediate(r));
  });

  act(() => tree.unmount());
  await act(async () => {
    mockFailRead(error());
    await new Promise((r) => setImmediate(r));
  });

  expect(useToastStore.getState().current).toBeNull();
  expect(handleUpgradeRequired).not.toHaveBeenCalled();
  expect(router.back).not.toHaveBeenCalled();
});
