// PHASE4_ROWS.md row 31: Send on the feature rating form
// (src/components/feedback/FeatureRatingForm.tsx, on Help and feedback) shows its spinner
// only on the next render, so a second tap in the same frame reaches the handler too. It
// must not post the rating twice or show two toasts.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import FeedbackScreen from '@/app/profile/feedback';
import { useToastStore } from '@/components/display/toastStore';
import en from '@/lib/i18n/locales/en.json';
import { loadFeedbackPromptState, saveFeedbackPromptState } from '@/lib/feedback/promptStore';
import { INITIAL_FEEDBACK_PROMPT_STATE } from '@/lib/feedback/throttle';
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

let held: (() => void)[] = [];
const answerAll = async () => {
  held.splice(0).forEach((answer) => answer());
  await settle();
  await settle();
};

beforeEach(async () => {
  await __resetForTests();
  await setQueueAccount('user-a');
  useToastStore.setState({ current: null });
  jest.mocked(loadFeedbackPromptState).mockReset().mockResolvedValue(INITIAL_FEEDBACK_PROMPT_STATE);
  jest.mocked(saveFeedbackPromptState).mockReset().mockResolvedValue(true);
  held = [];
  mockPost.mockReset().mockImplementation(() => new Promise((resolve) => held.push(() => resolve({ id: 'fb_1' }))));
});

afterEach(async () => {
  await answerAll();
  unmountAll();
  await act(() => setQueueAccount(null));
});

test('two taps on Send in the same frame post the rating once, with one toast', async () => {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <FeedbackScreen />
    </SafeAreaProvider>,
  );
  await settle();
  const byLabel = (label: string, role: string) =>
    findAll(tree, (p) => p.accessibilityLabel === label && p.accessibilityRole === role)[0];
  act(() => byLabel(en.feedback.features.photo_scan, 'checkbox').props.onPress());
  act(() => byLabel(en.feedback.rating.up, 'button').props.onPress());

  const toasts: string[] = [];
  const stop = useToastStore.subscribe((s, prev) => {
    if (s.current && s.current !== prev.current) toasts.push(s.current.message);
  });
  const press = byLabel(en.feedback.rating.send, 'button').props.onPress as () => void;
  act(() => {
    press();
    press();
  });
  expect(mockPost).toHaveBeenCalledTimes(1);

  await answerAll();
  stop();
  expect(toasts).toEqual([en.feedback.rating.sent]);
});

test('two taps on Try again after a failed send in the same frame post the rating once more', async () => {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <FeedbackScreen />
    </SafeAreaProvider>,
  );
  await settle();
  const byLabel = (label: string, role: string) =>
    findAll(tree, (p) => p.accessibilityLabel === label && p.accessibilityRole === role)[0];
  act(() => byLabel(en.feedback.features.photo_scan, 'checkbox').props.onPress());
  act(() => byLabel(en.feedback.rating.up, 'button').props.onPress());

  mockPost.mockRejectedValueOnce(new Error('offline'));
  act(() => byLabel(en.feedback.rating.send, 'button').props.onPress());
  await settle();

  const retry = findAll(tree, (p) => p.message === en.feedback.rating.error)[0].props.onRetry as () => void;
  act(() => {
    retry();
    retry();
  });
  expect(mockPost).toHaveBeenCalledTimes(2);
});
