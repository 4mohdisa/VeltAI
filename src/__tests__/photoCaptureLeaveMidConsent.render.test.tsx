// PHASE4_ROWS.md row 31: the meal photo capture (src/app/food/photo-capture.tsx) closed while
// its AI consent check is open. A check that lands after the screen closed opens no consent
// screen, takes no photo, starts no scan and shows nothing; one that lands while it is open
// still opens consent. Real screen; the consent check, the scan starts and the camera are mocked.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import PhotoCaptureScreen from '@/app/food/photo-capture';
import { useToastStore } from '@/components/display/toastStore';
import { hasAiConsent } from '@/lib/ai/consent';
import { startMultiPhotoScan, startPhotoScan } from '@/lib/data';
import { act, findAll, renderScreen, unmountAll } from './render/helpers';

const mockTakePicture = jest.fn();
jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  startPhotoScan: jest.fn(),
  startMultiPhotoScan: jest.fn(),
}));
jest.mock('@/lib/ai/consent', () => ({ hasAiConsent: jest.fn() }));
jest.mock('expo-camera', () =>
  jest.requireActual<typeof import('./render/cameraMock')>('./render/cameraMock').cameraMock(() => mockTakePicture),
);

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const settleAfter = (step: () => unknown) =>
  act(async () => {
    await step();
    await new Promise((r) => setImmediate(r));
  });

/** Render the screen, tap capture and hold the consent check open until `answer` is called. */
async function captureWithConsentHeld() {
  let answer: (ok: boolean) => void = () => undefined;
  jest.mocked(hasAiConsent).mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <PhotoCaptureScreen />
    </SafeAreaProvider>,
  );
  await settleAfter(() =>
    (findAll(tree, (p) => p.accessibilityLabel === 'Capture photo')[0].props.onPress as () => void)(),
  );
  return (ok: boolean) => settleAfter(() => answer(ok));
}

beforeEach(() => {
  mockTakePicture.mockReset().mockResolvedValue({ base64: 'IMG', uri: 'file://meal.jpg' });
  jest.mocked(hasAiConsent).mockReset();
  jest.mocked(startPhotoScan).mockClear();
  jest.mocked(startMultiPhotoScan).mockClear();
  jest.mocked(router.push).mockClear();
  jest.mocked(router.replace).mockClear();
  jest.mocked(router.back).mockClear();
  useToastStore.setState({ current: null });
});

afterEach(unmountAll);

test.each([false, true])('a consent check (%s) that lands after the screen closed opens and starts nothing', async (ok) => {
  const answer = await captureWithConsentHeld();
  unmountAll();
  await answer(ok);

  expect(router.push).not.toHaveBeenCalled();
  expect(router.replace).not.toHaveBeenCalled();
  expect(router.back).not.toHaveBeenCalled();
  expect(mockTakePicture).not.toHaveBeenCalled();
  expect(startPhotoScan).not.toHaveBeenCalled();
  expect(startMultiPhotoScan).not.toHaveBeenCalled();
  expect(useToastStore.getState().current).toBeNull();
});

test('a consent check with no consent while the screen is open opens the consent screen', async () => {
  const answer = await captureWithConsentHeld();
  await answer(false);

  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith('/ai-consent');
  expect(mockTakePicture).not.toHaveBeenCalled();
});
