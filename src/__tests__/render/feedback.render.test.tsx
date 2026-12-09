// PHASE3_ROWS.md row 10: the Help and feedback screen (src/app/profile/feedback.tsx).
// Send stays disabled until a category is chosen and the message has text; the
// device switch starts off, and the request body carries app_version and
// device_model only when it is on. The feature rating and My feedback sections
// (PHASE4_ROWS.md row 14a) are covered in feedbackRating.render.test.tsx.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import FeedbackScreen from '@/app/profile/feedback';
import { useToastStore } from '@/components/display/toastStore';
import en from '@/lib/i18n/locales/en.json';
import { __resetForTests, closeQueueSession, setQueueAccount } from '@/lib/offline/queue';
import { useSettingsStore } from '@/lib/settings/store';
import { act, allText, findAll, renderScreen } from './helpers';

const mockPost = jest.fn();

jest.mock('@/lib/api', () => ({
  api: { feedback: { post: (...args: unknown[]) => mockPost(...args), list: async () => [] } },
}));

jest.mock('@/components/display/LoadingSkeleton', () => ({ SkeletonList: () => null }));

jest.mock('@/lib/appVersion', () => ({ VERSION_LABEL: '1.4.0 (12)' }));

jest.mock('expo-device', () => ({ modelName: 'iPhone 16 Pro' }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

beforeEach(async () => {
  await __resetForTests();
  await setQueueAccount('user-a');
  useToastStore.setState({ current: null });
  jest.mocked(router.back).mockClear();
  mockPost.mockReset().mockResolvedValue({ id: 'fb_1' });
});

async function render() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <FeedbackScreen />
    </SafeAreaProvider>,
  );
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
  return tree;
}

type Tree = Awaited<ReturnType<typeof render>>;

const byLabel = (tree: Tree, label: string, role?: string) =>
  findAll(tree, (p) => p.accessibilityLabel === label && (role === undefined || p.accessibilityRole === role))[0];

const sendButton = (tree: Tree) => byLabel(tree, en.feedback.send, 'button');
const deviceSwitch = (tree: Tree) => byLabel(tree, en.feedback.includeDevice, 'switch');

async function fill(tree: Tree, text: string) {
  await act(async () => {
    byLabel(tree, en.feedback.categoryBug, 'button').props.onPress();
  });
  await act(async () => {
    byLabel(tree, en.feedback.messageLabel).props.onChangeText(text);
  });
}

async function pressSend(tree: Tree) {
  await act(async () => {
    sendButton(tree).props.onPress();
  });
}

test('the screen renders its category options, message box, switch and Send button', async () => {
  const tree = await render();
  for (const label of [en.feedback.categoryBug, en.feedback.categoryIdea, en.feedback.categoryAccount, en.feedback.categoryOther]) {
    expect(byLabel(tree, label, 'button')).toBeDefined();
  }
  expect(byLabel(tree, en.feedback.messageLabel)).toBeDefined();
  expect(deviceSwitch(tree)).toBeDefined();
  expect(sendButton(tree)).toBeDefined();
});

test('Send is disabled with no category, even with text', async () => {
  const tree = await render();
  await act(async () => {
    byLabel(tree, en.feedback.messageLabel).props.onChangeText('The scan froze');
  });
  expect(sendButton(tree).props.accessibilityState.disabled).toBe(true);
});

test('Send is enabled with a category and text', async () => {
  const tree = await render();
  await fill(tree, 'The scan froze');
  expect(sendButton(tree).props.accessibilityState.disabled).toBe(false);
});

test('the device switch starts off and its hint is set', async () => {
  const node = deviceSwitch(await render());
  expect(node.props.value).toBe(false);
  expect(node.props.accessibilityHint).toBe(en.feedback.includeDeviceHint);
});

test('Ask me for feedback shows on, with its helper, and toggling it calls the setter', async () => {
  const setAskForFeedback = jest.fn();
  useSettingsStore.setState({ askForFeedback: true, setAskForFeedback });
  const tree = await render();
  const toggle = byLabel(tree, en.feedback.askForFeedback, 'switch');
  expect(toggle.props.value).toBe(true);
  expect(findAll(tree, (p) => p.children === en.feedback.askForFeedbackHelper)).not.toHaveLength(0);

  await act(async () => {
    toggle.props.onValueChange(false);
  });
  expect(setAskForFeedback).toHaveBeenCalledWith(false);
  useSettingsStore.getState().reset();
});

describe("Don't ask about this feature", () => {
  const featureSwitch = (tree: Tree, name: string) => byLabel(tree, name, 'switch');

  afterEach(() => useSettingsStore.getState().reset());

  test('lists every feature, on for those chosen and off for the rest', async () => {
    useSettingsStore.setState({ dontAskAgain: ['goals'] });
    const tree = await render();
    expect(allText(tree)).toContain(en.feedback.dontAskTitle);
    expect(featureSwitch(tree, en.feedback.features.goals).props.value).toBe(true);
    expect(featureSwitch(tree, en.feedback.features.streaks).props.value).toBe(false);
    for (const name of Object.values(en.feedback.features)) {
      expect(featureSwitch(tree, name).props.disabled).toBeFalsy();
    }
  });

  test('turning one on changes that feature only', async () => {
    const tree = await render();
    await act(async () => {
      featureSwitch(tree, en.feedback.features.barcode_scan).props.onValueChange(true);
    });
    expect(useSettingsStore.getState().dontAskAgain).toEqual(['barcode_scan']);
    expect(featureSwitch(tree, en.feedback.features.barcode_scan).props.value).toBe(true);
    expect(featureSwitch(tree, en.feedback.features.photo_scan).props.value).toBe(false);

    await act(async () => {
      featureSwitch(tree, en.feedback.features.barcode_scan).props.onValueChange(false);
    });
    expect(useSettingsStore.getState().dontAskAgain).toEqual([]);
  });

  test('disabled, keeping their values, while Ask me for feedback is off', async () => {
    useSettingsStore.setState({ askForFeedback: false, dontAskAgain: ['goals'] });
    const tree = await render();
    const goals = featureSwitch(tree, en.feedback.features.goals);
    expect(goals.props.disabled).toBe(true);
    expect(goals.props.accessibilityState).toEqual({ checked: true, disabled: true });
    expect(featureSwitch(tree, en.feedback.features.streaks).props.disabled).toBe(true);
  });
});

test('with the switch off, the request has only category and the trimmed message', async () => {
  const tree = await render();
  await fill(tree, '  The scan froze  ');
  await pressSend(tree);
  expect(mockPost).toHaveBeenCalledTimes(1);
  expect(mockPost.mock.calls[0][0]).toEqual({ category: 'bug', message: 'The scan froze' });
});

test('with the switch on, the request also has app_version and device_model', async () => {
  const tree = await render();
  await fill(tree, 'The scan froze');
  await act(async () => {
    deviceSwitch(tree).props.onValueChange(true);
  });
  await pressSend(tree);
  expect(mockPost.mock.calls[0][0]).toEqual({
    category: 'bug',
    message: 'The scan froze',
    app_version: '1.4.0 (12)',
    device_model: 'iPhone 16 Pro',
  });
});

test('a failed send keeps the typed text', async () => {
  mockPost.mockRejectedValueOnce(new Error('offline'));
  const tree = await render();
  await fill(tree, 'The scan froze');
  await pressSend(tree);
  expect(byLabel(tree, en.feedback.messageLabel).props.value).toBe('The scan froze');
});

const LEAVING: [string, () => Promise<void>][] = [
  ['sign out', closeQueueSession],
  ['account switch', () => setQueueAccount('user-b')],
];

const WRONG_SHAPES: [string, unknown][] = [
  ['a reply with no id', {}],
  ['an id that is not text', { id: 1 }],
  ['a list', [{ id: 'fb_1' }]],
  ['a text reply', 'fb_1'],
  ['a null body', null],
  ['no body', undefined],
];

describe('the reply to a send', () => {
  async function sendAndHold() {
    let settleReply: { resolve: (v: unknown) => void; reject: (e: Error) => void } | undefined;
    mockPost.mockReturnValueOnce(new Promise((resolve, reject) => (settleReply = { resolve, reject })));
    const tree = await render();
    await fill(tree, 'The scan froze');
    await pressSend(tree);
    const after = async (reply: () => void) => {
      reply();
      await act(async () => {
        await new Promise((r) => setImmediate(r));
      });
    };
    return {
      tree,
      answer: (reply: unknown) => after(() => settleReply?.resolve(reply)),
      accept: () => after(() => settleReply?.resolve({ id: 'fb_1' })),
      refuse: () => after(() => settleReply?.reject(new Error('offline'))),
    };
  }
  const toast = () => useToastStore.getState().current;

  test('in the same account: the sent toast, and back', async () => {
    const { accept } = await sendAndHold();
    await accept();
    expect(toast()).toMatchObject({ message: en.feedback.sent, tone: 'success' });
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  // Opened with nothing behind it (a link, a restored app), a sent report used to stay on the
  // filled form, where Send would post it again.
  test('in the same account, with nothing to go back to: the sent toast, and Profile', async () => {
    const canGoBack = jest.spyOn(router, 'canGoBack').mockReturnValue(false);
    try {
      const { accept } = await sendAndHold();
      await accept();
      expect(toast()).toMatchObject({ message: en.feedback.sent, tone: 'success' });
      expect(router.replace).toHaveBeenCalledWith('/profile');
      expect(router.back).not.toHaveBeenCalled();
    } finally {
      canGoBack.mockRestore();
    }
  });

  test('in the same account, a failure: the error toast, and no back', async () => {
    const { refuse } = await sendAndHold();
    await refuse();
    expect(toast()).toMatchObject({ message: en.feedback.error, tone: 'error' });
    expect(router.back).not.toHaveBeenCalled();
  });

  test('in the same account, a wrong shape: the same message can be sent again', async () => {
    const { tree, answer } = await sendAndHold();
    await answer({});
    await pressSend(tree);
    expect(mockPost).toHaveBeenCalledTimes(2);
    expect(mockPost.mock.calls[1]).toEqual(mockPost.mock.calls[0]);
    expect(toast()).toMatchObject({ message: en.feedback.sent, tone: 'success' });
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  test.each(WRONG_SHAPES)('%s, late after a sign out: the form starts afresh, not sending', async (_shape, reply) => {
    const { tree, answer } = await sendAndHold();
    await act(closeQueueSession);
    await answer(reply);
    expect(byLabel(tree, en.feedback.messageLabel).props.value).toBe('');
    expect(byLabel(tree, en.feedback.categoryBug, 'button').props.accessibilityState.selected).toBe(false);
    expect(sendButton(tree).props.accessibilityState.busy).toBe(false);
  });

  describe.each(WRONG_SHAPES)('%s', (_label, reply) => {
    test('is a failed send: the error toast, no back, and the form kept to send again', async () => {
      const { tree, answer } = await sendAndHold();
      await answer(reply);
      expect(toast()).toMatchObject({ message: en.feedback.error, tone: 'error' });
      expect(router.back).not.toHaveBeenCalled();
      expect(byLabel(tree, en.feedback.messageLabel).props.value).toBe('The scan froze');
      expect(byLabel(tree, en.feedback.categoryBug, 'button').props.accessibilityState.selected).toBe(true);
      expect(sendButton(tree).props.accessibilityState.disabled).toBe(false);
    });

    test.each(LEAVING)('after a %s: no toast and no back', async (_leaving, leave) => {
      const { answer } = await sendAndHold();
      await act(leave);
      await answer(reply);
      expect(toast()).toBeNull();
      expect(router.back).not.toHaveBeenCalled();
    });
  });

  describe.each(LEAVING)('after a %s', (_label, leave) => {
    test.each(['accept', 'refuse'] as const)('%s: no toast, no back, and no longer sending', async (reply) => {
      const sent = await sendAndHold();
      await act(leave);
      await sent[reply]();
      expect(toast()).toBeNull();
      expect(router.back).not.toHaveBeenCalled();
      expect(findAll(sent.tree, (p) => p.title === en.feedback.send)[0].props.loading).toBe(false);
    });
  });
});
