// PHASE4_ROWS.md row 31: the label scan (src/app/food/label-scan.tsx) closed while its AI
// consent check is open. A check that lands after the screen closed opens no consent screen,
// takes no photo, reads no label and shows nothing; one that lands while it is open still
// opens consent. Real screen; the consent check, the label read, analytics and the camera are mocked.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import LabelScanScreen from '@/app/food/label-scan';
import { useToastStore } from '@/components/display/toastStore';
import { hasAiConsent } from '@/lib/ai/consent';
import { track } from '@/lib/analytics';
import en from '@/lib/i18n/locales/en.json';
import { act, findAll, renderScreen, unmountAll } from './render/helpers';

const mockTakePicture = jest.fn();
const mockReadLabel = jest.fn();
jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  api: { scan: { label: (base64: string) => mockReadLabel(base64) } },
}));
jest.mock('@/lib/ai/consent', () => ({ hasAiConsent: jest.fn() }));
jest.mock('@/lib/analytics', () => ({ ...jest.requireActual('@/lib/analytics'), track: jest.fn() }));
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
      <LabelScanScreen />
    </SafeAreaProvider>,
  );
  await settleAfter(() =>
    (findAll(tree, (p) => p.accessibilityLabel === en.labelScan.captureLabel)[0].props.onPress as () => void)(),
  );
  return (ok: boolean) => settleAfter(() => answer(ok));
}

beforeEach(() => {
  mockTakePicture.mockReset().mockResolvedValue({ base64: 'aGVsbG8=' });
  mockReadLabel.mockReset().mockReturnValue(new Promise(() => undefined));
  jest.mocked(hasAiConsent).mockReset();
  jest.mocked(track).mockClear();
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
  expect(mockReadLabel).not.toHaveBeenCalled();
  expect(track).not.toHaveBeenCalledWith('scan_started', expect.anything());
  expect(useToastStore.getState().current).toBeNull();
});

test('a consent check with no consent while the screen is open opens the consent screen', async () => {
  const answer = await captureWithConsentHeld();
  await answer(false);

  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith('/ai-consent');
  expect(mockTakePicture).not.toHaveBeenCalled();
});
