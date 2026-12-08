// The Add menu replaces itself with a scanner, so a scanner opened from a menu that was the
// first screen (a link) has nothing behind it. Close and Not now then go to the Food tab;
// they used to call router.back(), which does nothing there, and left the user on the camera.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import BarcodeScanScreen from '@/app/food/barcode-scan';
import PhotoCaptureScreen from '@/app/food/photo-capture';
import en from '@/lib/i18n/locales/en.json';
import { act, findAll, renderScreen } from './helpers';

let mockGranted = true;
jest.mock('@/lib/ai/consent', () => ({ hasAiConsent: jest.fn(() => Promise.resolve(true)) }));
jest.mock('expo-camera', () =>
  jest
    .requireActual<typeof import('./cameraMock')>('./cameraMock')
    .cameraMock(
      () => jest.fn(),
      () => ({ granted: mockGranted, canAskAgain: true }),
    ),
);

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

beforeEach(() => {
  jest.spyOn(router, 'canGoBack').mockReturnValue(false);
  jest.mocked(router.replace).mockClear();
  jest.mocked(router.back).mockClear();
});
afterEach(() => jest.restoreAllMocks());

const CASES = [
  ['photo capture, Close', PhotoCaptureScreen, true, en.photoCapture.close],
  ['photo capture, Not now', PhotoCaptureScreen, false, en.camera.notNow],
  ['barcode scan, Close', BarcodeScanScreen, true, en.barcodeScan.close],
  ['barcode scan, Not now', BarcodeScanScreen, false, en.camera.notNow],
] as const;

test.each(CASES)('%s with nothing behind goes to the Food tab', (_name, Screen, granted, label) => {
  mockGranted = granted;
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <Screen />
    </SafeAreaProvider>,
  );
  const control = findAll(tree, (p) => (p.accessibilityLabel === label || p.title === label) && typeof p.onPress === 'function')[0];
  act(() => (control.props.onPress as () => void)());

  // Was router.back(), with nothing to go back to.
  expect(router.back).not.toHaveBeenCalled();
  expect(router.replace).toHaveBeenCalledWith('/(tabs)/food');
});
