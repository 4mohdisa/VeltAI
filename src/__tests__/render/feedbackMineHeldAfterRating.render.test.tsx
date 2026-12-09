// PHASE4_ROWS.md row 31: Help and feedback (src/app/profile/feedback.tsx). A sent rating
// reads My feedback again. That read used to swap the list already on screen for the
// loading skeleton, and when it failed it dropped the list for the error state, though the
// rating itself was saved. The list now stays through the read, and through a failed one.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import FeedbackScreen from '@/app/profile/feedback';
import { useToastStore } from '@/components/display/toastStore';
import { loadFeedbackPromptState, saveFeedbackPromptState } from '@/lib/feedback/promptStore';
import { INITIAL_FEEDBACK_PROMPT_STATE } from '@/lib/feedback/throttle';
import { __resetForTests, setQueueAccount } from '@/lib/offline/queue';
import en from '@/lib/i18n/locales/en.json';
import { act, allText, findAll, renderScreen, unmountAll } from './helpers';

const mockPost = jest.fn();
const mockList = jest.fn();

jest.mock('@/lib/api', () => ({
  api: {
    feedback: { post: (...args: unknown[]) => mockPost(...args), list: (...args: unknown[]) => mockList(...args) },
    analytics: { events: jest.fn().mockResolvedValue({ accepted: 1 }) },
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
const { rating, features, mine } = en.feedback;
const HELD = { id: '1', kind: 'message', category: 'idea', message: 'Add a widget', created_at: '2026-11-30T09:00:00.000Z' };
const NEW = { id: '2', kind: 'feature_rating', feature: 'barcode_scan', rating: 'down', message: null, created_at: '2026-12-01T09:00:00.000Z' };

const flush = () => act(async () => new Promise((r) => setImmediate(r)));

type Tree = ReturnType<typeof renderScreen>;

const loading = (tree: Tree) => findAll(tree, (p) => p.testID === 'my-feedback-loading').length > 0;

async function press(tree: Tree, label: string, role: string) {
  await act(async () => {
    findAll(tree, (p) => p.accessibilityLabel === label && p.accessibilityRole === role)[0].props.onPress();
  });
  await flush();
}

/** Opens the screen with one message held, then sends a rating: the list is read again. */
async function sendRatingOverHeldList() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <FeedbackScreen />
    </SafeAreaProvider>,
  );
  await flush();
  expect(allText(tree)).toContain(HELD.message);
  await press(tree, features.barcode_scan, 'checkbox');
  await press(tree, rating.down, 'button');
  await press(tree, rating.send, 'button');
  expect(mockPost).toHaveBeenCalledTimes(1);
  expect(mockList).toHaveBeenCalledTimes(2);
  return tree;
}

beforeEach(async () => {
  await __resetForTests();
  await setQueueAccount('user-a');
  useToastStore.setState({ current: null });
  mockPost.mockReset().mockResolvedValue({ id: 'fb_1' });
  mockList.mockReset().mockResolvedValueOnce([HELD]);
  jest.mocked(loadFeedbackPromptState).mockReset().mockResolvedValue(INITIAL_FEEDBACK_PROMPT_STATE);
  jest.mocked(saveFeedbackPromptState).mockReset().mockResolvedValue(true);
});

afterEach(unmountAll);

test('the list held stays on screen while a sent rating reads it again, then shows the rating', async () => {
  let finish: (items: unknown[]) => void = () => undefined;
  mockList.mockReturnValueOnce(new Promise((r) => (finish = r)));
  const tree = await sendRatingOverHeldList();

  expect(loading(tree)).toBe(false);
  expect(allText(tree)).toContain(HELD.message);

  await act(async () => finish([NEW, HELD]));
  await flush();
  expect(allText(tree)).toContain(`${features.barcode_scan} · ${rating.down}`);
  expect(allText(tree)).toContain(HELD.message);
});

test('a failed read after a sent rating keeps the list held, with no error in its place', async () => {
  mockList.mockRejectedValueOnce(new Error('offline'));
  const tree = await sendRatingOverHeldList();

  expect(allText(tree)).toContain(HELD.message);
  expect(allText(tree)).not.toContain(mine.error);
});
