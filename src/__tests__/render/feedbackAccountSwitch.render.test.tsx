// PHASE4_ROWS.md row 31, item 12: Help and feedback (src/app/profile/feedback.tsx) belongs to
// the account that typed it. Real screen, rating form and queue; the api and the prompt store
// are mocked.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import FeedbackScreen from '@/app/profile/feedback';
import { useToastStore } from '@/components/display/toastStore';
import { INITIAL_FEEDBACK_PROMPT_STATE } from '@/lib/feedback/throttle';
import en from '@/lib/i18n/locales/en.json';
import { __resetForTests, closeQueueSession, setQueueAccount } from '@/lib/offline/queue';
import { act, allText, findAll, renderScreen, unmountAll } from './helpers';

const mockPost = jest.fn();
const mockList = jest.fn();
jest.mock('@/lib/api', () => ({
  api: { feedback: { post: (...args: unknown[]) => mockPost(...args), list: () => mockList() } },
}));

jest.mock('@/components/display/LoadingSkeleton', () => ({ SkeletonList: () => null }));

jest.mock('@/lib/feedback/promptStore', () => ({
  loadFeedbackPromptState: async () => mockPrompts,
  saveFeedbackPromptState: async () => true,
}));
const mockPrompts = INITIAL_FEEDBACK_PROMPT_STATE;

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const { feedback } = en;
const MESSAGE = 'The scan froze';
const NOTE = 'Too slow on my phone';

type Tree = ReturnType<typeof renderScreen>;

const settleAfter = (step: () => unknown) =>
  act(async () => {
    await step();
    await new Promise((r) => setImmediate(r));
  });

const byLabel = (tree: Tree, label: string, role?: string) =>
  findAll(tree, (p) => p.accessibilityLabel === label && (role === undefined || p.accessibilityRole === role))[0].props;

const press = (tree: Tree, label: string, role: string) =>
  settleAfter(() => {
    (byLabel(tree, label, role).onPress as () => void)();
  });

const type = (tree: Tree, label: string, text: string) =>
  settleAfter(() => {
    (byLabel(tree, label).onChangeText as (v: string) => void)(text);
  });

/** The screen of A, with every field of both forms filled in. */
async function renderFilled() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <FeedbackScreen />
    </SafeAreaProvider>,
  );
  await settleAfter(() => undefined);
  await press(tree, feedback.categoryBug, 'button');
  await type(tree, feedback.messageLabel, MESSAGE);
  await settleAfter(() => {
    (byLabel(tree, feedback.includeDevice, 'switch').onValueChange as (v: boolean) => void)(true);
  });
  await press(tree, feedback.features.goals, 'checkbox');
  await press(tree, feedback.rating.down, 'button');
  await type(tree, feedback.rating.noteLabel, NOTE);
  expect(byLabel(tree, feedback.messageLabel).value).toBe(MESSAGE);
  expect(byLabel(tree, feedback.features.goals, 'checkbox').accessibilityState).toMatchObject({ checked: true });
  return tree;
}

function expectEmpty(tree: Tree) {
  expect(byLabel(tree, feedback.messageLabel).value).toBe('');
  expect(byLabel(tree, feedback.rating.noteLabel).value).toBe('');
  expect(byLabel(tree, feedback.includeDevice, 'switch').value).toBe(false);
  for (const label of [feedback.categoryBug, feedback.rating.down]) {
    expect(byLabel(tree, label, 'button').accessibilityState).toMatchObject({ selected: false });
  }
  expect(byLabel(tree, feedback.features.goals, 'checkbox').accessibilityState).toMatchObject({ checked: false });
  expect(allText(tree)).not.toContain(feedback.rating.error);
  expect(findAll(tree, (p) => p.loading === true)).toHaveLength(0);
}

const LEAVING: [string, () => Promise<void>][] = [
  ['a switch to B', () => setQueueAccount('user-b')],
  [
    'a sign-out, then a sign-in as B',
    async () => {
      await closeQueueSession();
      await setQueueAccount(null);
      await setQueueAccount('user-b');
    },
  ],
];

beforeEach(async () => {
  await __resetForTests();
  await setQueueAccount('user-a');
  useToastStore.setState({ current: null });
  mockPost.mockReset();
  mockList.mockReset().mockResolvedValue([]);
});

afterEach(unmountAll);

describe.each(LEAVING)('after %s', (_label, leave) => {
  test('every field is empty, and the list is read once more', async () => {
    const tree = await renderFilled();
    await settleAfter(leave);
    expectEmpty(tree);
    expect(mockList).toHaveBeenCalledTimes(2);
  });

  test('a rating that failed for A is not shown', async () => {
    mockPost.mockRejectedValueOnce(new Error('offline'));
    const tree = await renderFilled();
    await press(tree, feedback.rating.send, 'button');
    expect(allText(tree)).toContain(feedback.rating.error);
    await settleAfter(leave);
    expectEmpty(tree);
  });

  describe.each([
    ['message', feedback.send],
    ['rating', feedback.rating.send],
  ])("A's %s still being sent", (_kind, send) => {
    test.each(['saved', 'failed'] as const)('shows nothing on the screen of B when it is %s', async (outcome) => {
      let end = { saved: () => undefined as void, failed: () => undefined as void };
      mockPost.mockReturnValueOnce(
        new Promise((resolve, reject) => {
          end = { saved: () => resolve({ id: 'fb_1' }), failed: () => reject(new Error('offline')) };
        }),
      );
      const tree = await renderFilled();
      await press(tree, send, 'button');
      expect(mockPost).toHaveBeenCalledTimes(1);

      await settleAfter(leave);
      expectEmpty(tree);
      await type(tree, feedback.messageLabel, 'From B');
      await settleAfter(end[outcome]);
      expect(byLabel(tree, feedback.messageLabel).value).toBe('From B');
      expect(allText(tree)).not.toContain(feedback.rating.error);
      expect(useToastStore.getState().current).toBeNull();
      expect(router.back).not.toHaveBeenCalled();
    });
  });
});

describe.each(LEAVING)("A's My feedback list answered after %s", (_label, leave) => {
  test('is not shown to B, and B sees its own list', async () => {
    let answerA: (items: unknown) => void = () => undefined;
    mockList.mockReturnValueOnce(new Promise((resolve) => (answerA = resolve)));
    const tree = renderScreen(
      <SafeAreaProvider initialMetrics={METRICS}>
        <FeedbackScreen />
      </SafeAreaProvider>,
    );
    await settleAfter(leave);
    await settleAfter(() =>
      answerA([{ id: 'fb_a', created_at: '2026-11-30T09:00:00Z', kind: 'message', category: 'bug', message: MESSAGE }]),
    );
    expect(mockList).toHaveBeenCalledTimes(2);
    expect(allText(tree)).not.toContain(MESSAGE);
    expect(allText(tree)).toContain(feedback.mine.emptyTitle);
  });
});
