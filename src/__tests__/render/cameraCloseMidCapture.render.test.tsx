// Row 31, round 1573: a photo being taken when the scan screen closes. expo-camera rejects it
// ("Camera unmounted during taking photo process"), or it finishes just as the screen goes.
// Either way the screen is gone: no toast, no scan started, no label sent to be read and no
// navigation. Only the camera, the AI consent answer, the scan starts and the label read are mocked.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import LabelScanScreen from '@/app/food/label-scan';
import PhotoCaptureScreen from '@/app/food/photo-capture';
import { useToastStore } from '@/components/display/toastStore';
import { api } from '@/lib/api';
import { startMultiPhotoScan, startPhotoScan } from '@/lib/data';
import { act, findAll, renderScreen } from './helpers';

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

let mockPicture: { resolve: (p: { base64: string }) => void; reject: (e: Error) => void };
jest.mock('@/lib/ai/consent', () => ({ hasAiConsent: jest.fn(() => Promise.resolve(true)) }));
jest.mock('expo-camera', () =>
  jest
    .requireActual<typeof import('./cameraMock')>('./cameraMock')
    .cameraMock(() => jest.fn(() => new Promise((resolve, reject) => (mockPicture = { resolve, reject })))),
);
jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  api: { scan: { label: jest.fn(() => new Promise(() => undefined)) } },
}));
jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  startPhotoScan: jest.fn(),
  startMultiPhotoScan: jest.fn(),
}));

beforeEach(() => {
  useToastStore.getState().dismiss();
  jest.mocked(api.scan.label).mockClear();
  jest.mocked(startPhotoScan).mockClear();
  jest.mocked(startMultiPhotoScan).mockClear();
  jest.mocked(router.replace).mockClear();
  jest.mocked(router.back).mockClear();
});

const settle = () => new Promise((r) => setImmediate(r));

const SCREENS = [
  ['label scan', LabelScanScreen, 'Capture label'],
  ['photo capture', PhotoCaptureScreen, 'Capture photo'],
] as const;

const ENDS = [
  ['the camera rejects', () => mockPicture.reject(new Error('Camera unmounted during taking photo process'))],
  ['the photo comes back', () => mockPicture.resolve({ base64: 'aGVsbG8=' })],
] as const;

describe.each(SCREENS)('%s', (_name, Screen, captureLabel) => {
  test.each(ENDS)('closed while a photo is taken, then %s: nothing shows, starts or moves', async (_end, end) => {
    const tree = renderScreen(
      <SafeAreaProvider initialMetrics={METRICS}>
        <Screen />
      </SafeAreaProvider>,
    );
    await act(async () => {
      (findAll(tree, (p) => p.accessibilityLabel === captureLabel)[0].props.onPress as () => void)();
      await settle();
    });

    act(() => tree.unmount());
    await act(async () => {
      end();
      await settle();
    });

    expect(useToastStore.getState().current).toBeNull();
    expect(api.scan.label).not.toHaveBeenCalled();
    expect(startPhotoScan).not.toHaveBeenCalled();
    expect(startMultiPhotoScan).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
    expect(router.back).not.toHaveBeenCalled();
  });
});
