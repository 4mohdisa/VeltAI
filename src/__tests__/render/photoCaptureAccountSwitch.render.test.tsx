// Row 31, round 618: meal photos taken by one account belong to that account. When another
// account signs in, or the user signs out, with the camera screen still open, the photos go and
// Use sends nothing. Only the camera, the AI consent answer and the scan starts are mocked.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import PhotoCaptureScreen from '@/app/food/photo-capture';
import { startMultiPhotoScan, startPhotoScan } from '@/lib/data';
import en from '@/lib/i18n/locales/en.json';
import { closeQueueSession, setQueueAccount } from '@/lib/offline/queue';
import { act, findAll, renderScreen, unmountAll } from './helpers';

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

jest.mock('@/lib/ai/consent', () => ({ hasAiConsent: jest.fn(() => Promise.resolve(true)) }));
jest.mock('expo-camera', () =>
  jest
    .requireActual<typeof import('./cameraMock')>('./cameraMock')
    .cameraMock(() => jest.fn(() => Promise.resolve({ base64: 'aGVsbG8=', uri: 'file:///meal.jpg' }))),
);
jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  startPhotoScan: jest.fn(),
  startMultiPhotoScan: jest.fn(),
}));

const LEAVING: [string, () => Promise<void>][] = [
  ['another account signs in', () => setQueueAccount('user-b')],
  ['the user signs out', closeQueueSession],
];

type Tree = ReturnType<typeof renderScreen>;
const settle = () => new Promise((r) => setImmediate(r));
const thumbnails = (tree: Tree) =>
  findAll(tree, (p) => p.accessibilityLabel === en.photoCapture.removeShot.replace('{{angle}}', en.photoCapture.angleTop)).length;
const useButtons = (tree: Tree) => findAll(tree, (p) => p.title === en.photoCapture.usePhoto && typeof p.onPress === 'function');

beforeEach(async () => {
  jest.mocked(startPhotoScan).mockClear();
  jest.mocked(startMultiPhotoScan).mockClear();
  await setQueueAccount('user-a');
});

afterEach(unmountAll);

test.each(LEAVING)('when %s, the photo taken goes and Use sends no scan', async (_, leave) => {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <PhotoCaptureScreen />
    </SafeAreaProvider>,
  );
  await act(async () => {
    (findAll(tree, (p) => p.accessibilityLabel === en.photoCapture.capturePhoto)[0].props.onPress as () => void)();
    await settle();
  });
  expect(thumbnails(tree) > 0).toBe(true);

  await act(async () => {
    await leave();
    await settle();
  });

  expect(thumbnails(tree)).toBe(0);
  await act(async () => {
    useButtons(tree).forEach((b) => (b.props.onPress as () => void)());
    await settle();
  });
  expect(jest.mocked(startMultiPhotoScan).mock.calls.length + jest.mocked(startPhotoScan).mock.calls.length).toBe(0);
});
