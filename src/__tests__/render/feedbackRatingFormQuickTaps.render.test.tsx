// Round 488: the feature picker on the rating form (src/components/feedback/FeatureRatingForm.tsx,
// on Help and feedback) is one choice and has no reason chips. Two feature chips tapped before
// the next draw keep the last one, and that is the feature sent. The thumbs field is one choice
// too: up then down before the next draw keeps down. Guard only: no bug was found.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import FeedbackScreen from '@/app/profile/feedback';
import { loadFeedbackPromptState, saveFeedbackPromptState } from '@/lib/feedback/promptStore';
import { INITIAL_FEEDBACK_PROMPT_STATE } from '@/lib/feedback/throttle';
import en from '@/lib/i18n/locales/en.json';
import { __resetForTests, setQueueAccount } from '@/lib/offline/queue';
import { act, findAll, renderScreen, unmountAll } from './helpers';

const mockPost = jest.fn();

jest.mock('@/lib/api', () => ({
  api: {
    feedback: { post: (...args: unknown[]) => mockPost(...args), list: async () => [] },
    analytics: { events: async () => ({ accepted: 1 }) },
  },
}));

jest.mock('@/components/display/LoadingSkeleton', () => ({ SkeletonList: () => null }));

jest.mock('@/lib/feedback/promptStore', () => ({
  loadFeedbackPromptState: jest.fn(),
  saveFeedbackPromptState: jest.fn(),
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const settle = () =>
  act(async () => {
    await new Promise((r) => setImmediate(r));
  });

beforeEach(async () => {
  await __resetForTests();
  await setQueueAccount('user-a');
  jest.mocked(loadFeedbackPromptState).mockReset().mockResolvedValue(INITIAL_FEEDBACK_PROMPT_STATE);
  jest.mocked(saveFeedbackPromptState).mockReset().mockResolvedValue(true);
  mockPost.mockReset().mockResolvedValue({ id: 'fb_1' });
});

afterEach(async () => {
  await settle();
  unmountAll();
  await act(() => setQueueAccount(null));
});

const open = async () => {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <FeedbackScreen />
    </SafeAreaProvider>,
  );
  await settle();
  // The tree repeats a node per chip, so the first match stands for the chip.
  const byLabel = (label: string, role: string) =>
    findAll(tree, (p) => p.accessibilityLabel === label && p.accessibilityRole === role)[0];
  const press = (label: string, role: string) => byLabel(label, role).props.onPress as () => void;
  const send = async () => {
    await act(async () => press(en.feedback.rating.send, 'button')());
    await settle();
  };
  return { byLabel, press, send };
};

const { photo_scan, barcode_scan } = en.feedback.features;
const { up, down } = en.feedback.rating;

test('two feature taps before the next draw keep the last one, and it is the one sent', async () => {
  const { byLabel, press, send } = await open();
  const [photo, barcode] = [press(photo_scan, 'checkbox'), press(barcode_scan, 'checkbox')];
  act(() => {
    photo();
    barcode();
  });

  expect(byLabel(photo_scan, 'checkbox').props.accessibilityState).toEqual({ checked: false });
  expect(byLabel(barcode_scan, 'checkbox').props.accessibilityState).toEqual({ checked: true });

  act(() => press(up, 'button')());
  await send();
  expect(mockPost).toHaveBeenCalledTimes(1);
  expect(mockPost).toHaveBeenCalledWith(expect.objectContaining({ feature: 'barcode_scan', rating: 'up' }));
});

test('thumbs up then down before the next draw keeps down, with the feature, and both are sent', async () => {
  const { byLabel, press, send } = await open();
  act(() => press(photo_scan, 'checkbox')());
  const [thumbsUp, thumbsDown] = [press(up, 'button'), press(down, 'button')];
  act(() => {
    thumbsUp();
    thumbsDown();
  });

  expect(byLabel(up, 'button').props.accessibilityState).toEqual({ selected: false });
  expect(byLabel(down, 'button').props.accessibilityState).toEqual({ selected: true });
  expect(byLabel(photo_scan, 'checkbox').props.accessibilityState).toEqual({ checked: true });

  await send();
  expect(mockPost).toHaveBeenCalledTimes(1);
  expect(mockPost).toHaveBeenCalledWith(expect.objectContaining({ feature: 'photo_scan', rating: 'down' }));
});
