// PHASE4_ROWS.md row 14a: the feature rating and My feedback sections of Help
// and feedback (src/app/profile/feedback.tsx). EXECUTES the real screen and the
// real throttle; the API and the prompt store are mocked and the clock is fixed.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import FeedbackScreen from '@/app/profile/feedback';
import { useToastStore } from '@/components/display/toastStore';
import * as analytics from '@/lib/analytics';
import { FEATURE_KEYS } from '@/lib/feedback/features';
import { loadFeedbackPromptState, saveFeedbackPromptState } from '@/lib/feedback/promptStore';
import { INITIAL_FEEDBACK_PROMPT_STATE, type FeedbackPromptState } from '@/lib/feedback/throttle';
import { __resetForTests, closeQueueSession, setQueueAccount } from '@/lib/offline/queue';
import { useSettingsStore } from '@/lib/settings/store';
import en from '@/lib/i18n/locales/en.json';
import { act, allText, findAll, renderScreen } from './helpers';

const mockPost = jest.fn();
const mockList = jest.fn();
const mockEvents = jest.fn();

jest.mock('@/lib/api', () => ({
  api: {
    feedback: { post: (...args: unknown[]) => mockPost(...args), list: (...args: unknown[]) => mockList(...args) },
    analytics: { events: (...args: unknown[]) => mockEvents(...args) },
  },
}));

jest.mock('@/components/display/LoadingSkeleton', () => ({ SkeletonList: () => null }));

jest.mock('@/lib/appVersion', () => ({ VERSION_LABEL: '1.4.0 (12)' }));

jest.mock('expo-device', () => ({ modelName: 'iPhone 16 Pro' }));

jest.mock('@/lib/feedback/promptStore', () => ({
  loadFeedbackPromptState: jest.fn(),
  saveFeedbackPromptState: jest.fn(),
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const NOW = Date.UTC(2026, 10, 30, 9, 0, 0);
const DAY = 24 * 60 * 60 * 1000;
const { rating, features, mine } = en.feedback;
const load = jest.mocked(loadFeedbackPromptState);
const save = jest.mocked(saveFeedbackPromptState);

beforeEach(async () => {
  await __resetForTests();
  await setQueueAccount('user-a');
  useToastStore.setState({ current: null });
  jest.spyOn(Date, 'now').mockReturnValue(NOW);
  mockPost.mockReset().mockResolvedValue({ id: 'fb_1' });
  mockList.mockReset().mockResolvedValue([]);
  mockEvents.mockReset().mockResolvedValue({ accepted: 1 });
  load.mockReset().mockResolvedValue(INITIAL_FEEDBACK_PROMPT_STATE);
  save.mockReset().mockResolvedValue(true);
});

afterEach(() => {
  jest.restoreAllMocks();
});

const LEAVING: [string, () => Promise<void>][] = [
  ['sign out', closeQueueSession],
  ['account switch', () => setQueueAccount('user-b')],
];

const WRONG_SHAPES: [string, unknown][] = [
  ['a reply with no id', {}],
  ['an id that is not text', { id: 1 }],
  ['a list', [{ id: 'fb_1' }]],
  ['a null body', null],
  ['no body', undefined],
];

const flush = () => act(async () => new Promise((r) => setImmediate(r)));

async function render(over: Partial<FeedbackPromptState> = {}) {
  load.mockResolvedValue({ ...INITIAL_FEEDBACK_PROMPT_STATE, ...over });
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <FeedbackScreen />
    </SafeAreaProvider>,
  );
  await flush();
  return tree;
}

type Tree = Awaited<ReturnType<typeof render>>;

const byLabel = (tree: Tree, label: string, role?: string) =>
  findAll(tree, (p) => p.accessibilityLabel === label && (role === undefined || p.accessibilityRole === role))[0];
const sendButton = (tree: Tree) => byLabel(tree, rating.send, 'button');
const chip = (tree: Tree, label: string) => byLabel(tree, label, 'checkbox');

async function press(tree: Tree, label: string, role: string) {
  await act(async () => {
    byLabel(tree, label, role).props.onPress();
  });
  await flush();
}

async function pick(tree: Tree, feature: string) {
  await press(tree, feature, 'checkbox');
  await press(tree, rating.down, 'button');
}

async function typeNote(tree: Tree, text: string) {
  await act(async () => {
    byLabel(tree, rating.noteLabel).props.onChangeText(text);
  });
}

describe('feature picker', () => {
  test('lists every feature in the config, and nothing else', async () => {
    const tree = await render();
    const labels = findAll(tree, (p) => p.accessibilityRole === 'checkbox' && typeof p.onPress === 'function').map(
      (n) => n.props.accessibilityLabel,
    );
    expect([...new Set(labels)]).toEqual(FEATURE_KEYS.map((key) => features[key]));
  });

  test('keeps one choice, and a second tap clears it', async () => {
    const tree = await render();
    await press(tree, features.goals, 'checkbox');
    await press(tree, features.streaks, 'checkbox');
    expect(chip(tree, features.goals).props.accessibilityState.checked).toBe(false);
    expect(chip(tree, features.streaks).props.accessibilityState.checked).toBe(true);
    await press(tree, features.streaks, 'checkbox');
    expect(chip(tree, features.streaks).props.accessibilityState.checked).toBe(false);
  });

  test('Send needs a feature and a rating', async () => {
    const tree = await render();
    expect(sendButton(tree).props.accessibilityState.disabled).toBe(true);
    await press(tree, features.goals, 'checkbox');
    expect(sendButton(tree).props.accessibilityState.disabled).toBe(true);
    await press(tree, rating.up, 'button');
    expect(sendButton(tree).props.accessibilityState.disabled).toBe(false);
  });
});

describe('throttle', () => {
  test.each([
    ['rated within 30 days', { lastPromptByFeature: { goals: NOW - 30 * DAY + 1 }, lastPromptAt: NOW - 30 * DAY + 1 }],
    ['another feature rated within a day', { lastPromptByFeature: { export: NOW - DAY + 1 }, lastPromptAt: NOW - DAY + 1 }],
  ])('%s: says so and does not send', async (_name, over) => {
    const tree = await render(over);
    await pick(tree, features.goals);
    expect(allText(tree)).toContain(rating.recent);
    expect(sendButton(tree).props.accessibilityState.disabled).toBe(true);
    await press(tree, rating.send, 'button');
    expect(mockPost).not.toHaveBeenCalled();
  });

  test.each([true, false])(
    "a feature the user asked not to be asked about can still be rated (Ask me for feedback %s)",
    async (askForFeedback) => {
      useSettingsStore.setState({ askForFeedback, dontAskAgain: ['goals'] });
      const tree = await render();
      await pick(tree, features.goals);
      expect(allText(tree)).not.toContain(rating.recent);
      await press(tree, rating.send, 'button');
      expect(mockPost).toHaveBeenCalledWith(expect.objectContaining({ feature: 'goals' }));
      useSettingsStore.getState().reset();
    },
  );

  test('a sent rating holds back that feature, not the day', async () => {
    const tree = await render();
    await pick(tree, features.goals);
    await press(tree, rating.send, 'button');
    expect(save).toHaveBeenCalledWith(
      expect.objectContaining({ lastPromptAt: null, lastPromptByFeature: { goals: NOW } }),
    );
    await pick(tree, features.streaks);
    expect(allText(tree)).not.toContain(rating.recent);
    await pick(tree, features.goals);
    expect(allText(tree)).toContain(rating.recent);
  });

  test('a prompt time a year ahead, from a clock set back, is saved as the current time', async () => {
    const tree = await render({ lastPromptByFeature: { export: NOW + 365 * DAY } });
    await pick(tree, features.goals);
    await press(tree, rating.send, 'button');
    expect(save).toHaveBeenCalledWith(
      expect.objectContaining({ lastPromptAt: null, lastPromptByFeature: { export: NOW, goals: NOW } }),
    );
  });
});

describe('send', () => {
  test('posts the kind, feature, rating and trimmed note, then clears and reloads', async () => {
    const tree = await render();
    await pick(tree, features.barcode_scan);
    await typeNote(tree, '  Slow in low light  ');
    await press(tree, rating.send, 'button');
    expect(mockPost.mock.calls).toEqual([
      [{ kind: 'feature_rating', feature: 'barcode_scan', rating: 'down', note: 'Slow in low light' }],
    ]);
    expect(byLabel(tree, rating.noteLabel).props.value).toBe('');
    expect(chip(tree, features.barcode_scan).props.accessibilityState.checked).toBe(false);
    expect(mockList).toHaveBeenCalledTimes(2);
  });

  test('leaves out an empty note, and adds the device fields when the switch is on', async () => {
    const tree = await render();
    await act(async () => {
      byLabel(tree, en.feedback.includeDevice, 'switch').props.onValueChange(true);
    });
    await pick(tree, features.goals);
    await press(tree, rating.send, 'button');
    expect(mockPost.mock.calls[0][0]).toEqual({
      kind: 'feature_rating',
      feature: 'goals',
      rating: 'down',
      app_version: '1.4.0 (12)',
      device_model: 'iPhone 16 Pro',
    });
  });

  test('shows loading while sending', async () => {
    let finish: (v: { id: string }) => void = () => undefined;
    mockPost.mockReturnValueOnce(new Promise((r) => (finish = r)));
    const tree = await render();
    await pick(tree, features.goals);
    await press(tree, rating.send, 'button');
    expect(findAll(tree, (p) => p.title === rating.send)[0].props.loading).toBe(true);
    expect(chip(tree, features.goals).props.disabled).toBe(true);
    await act(async () => finish({ id: 'fb_1' }));
    await flush();
    expect(findAll(tree, (p) => p.title === rating.send)[0].props.loading).toBe(false);
  });

  test('a failure shows the error, keeps the answer, records nothing and can be retried', async () => {
    mockPost.mockRejectedValueOnce(new Error('offline'));
    const tree = await render();
    await pick(tree, features.goals);
    await typeNote(tree, 'Hard to edit');
    await press(tree, rating.send, 'button');
    expect(allText(tree)).toContain(rating.error);
    expect(byLabel(tree, rating.noteLabel).props.value).toBe('Hard to edit');
    expect(save).not.toHaveBeenCalled();
    await act(async () => {
      findAll(tree, (p) => p.message === rating.error)[0].props.onRetry();
    });
    await flush();
    expect(mockPost).toHaveBeenCalledTimes(2);
    expect(allText(tree)).not.toContain(rating.error);
  });
});

describe.each(LEAVING)('a rating reply after a %s', (_label, leave) => {
  async function rateAndLeave(reply: () => Promise<unknown>) {
    let land: (v: unknown) => void = () => undefined;
    mockPost.mockReturnValueOnce(new Promise((r) => (land = r)));
    const track = jest.spyOn(analytics, 'track');
    const tree = await render();
    await pick(tree, features.goals);
    await press(tree, rating.send, 'button');
    await act(leave);
    land(reply());
    await flush();
    expect(track).not.toHaveBeenCalled();
    expect(useToastStore.getState().current).toBeNull();
    expect(save).not.toHaveBeenCalled();
    expect(mockList).toHaveBeenCalledTimes(2); // the mount and the change of account
    expect(findAll(tree, (p) => p.title === rating.send)[0].props.loading).toBe(false);
    return allText(tree);
  }

  test('a saved rating: no toast, no event, no prompt record, no reload', async () => {
    await rateAndLeave(() => Promise.resolve({ id: 'fb_1' }));
  });

  test('a failure: the same, and no error', async () => {
    expect(await rateAndLeave(() => Promise.reject(new Error('offline')))).not.toContain(rating.error);
  });

  test.each(WRONG_SHAPES)('%s: the same, and no error', async (_shape, reply) => {
    expect(await rateAndLeave(() => Promise.resolve(reply))).not.toContain(rating.error);
  });

  test('no toast or reload when it comes while the saved rating is recorded', async () => {
    let recorded: (v: boolean) => void = () => undefined;
    save.mockReturnValueOnce(new Promise((r) => (recorded = r)));
    const tree = await render();
    await pick(tree, features.goals);
    await press(tree, rating.send, 'button');
    expect(save).toHaveBeenCalledTimes(1);
    await act(leave);
    recorded(true);
    await flush();
    expect(useToastStore.getState().current).toBeNull();
    expect(mockList).toHaveBeenCalledTimes(2); // the mount and the change of account
  });
});

describe('a rating reply in the same account', () => {
  async function rate(reply: unknown) {
    mockPost.mockResolvedValueOnce(reply);
    const track = jest.spyOn(analytics, 'track');
    const tree = await render();
    await pick(tree, features.goals);
    await typeNote(tree, 'Hard to edit');
    await press(tree, rating.send, 'button');
    return { tree, track };
  }
  const note = (tree: Tree) => byLabel(tree, rating.noteLabel).props.value;
  const isPicked = (tree: Tree) => chip(tree, features.goals).props.accessibilityState.checked;
  const isRated = (tree: Tree) => byLabel(tree, rating.down, 'button').props.accessibilityState.selected;

  test('with a text id: the form clears and the prompt is recorded', async () => {
    const { tree, track } = await rate({ id: 'fb_1' });
    expect([note(tree), isPicked(tree), isRated(tree)]).toEqual(['', false, false]);
    expect(allText(tree)).not.toContain(rating.error);
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ lastPromptByFeature: { goals: NOW } }));
    expect(track).toHaveBeenCalledTimes(1);
  });

  test.each([
    ['stored', true],
    ['not stored', false],
  ])('saved, with its prompt %s: thanks, no error, sent once, and the next rating held back', async (_label, isStored) => {
    save.mockResolvedValueOnce(isStored);
    const { tree, track } = await rate({ id: 'fb_1' });
    expect(useToastStore.getState().current).toMatchObject({ message: rating.sent, tone: 'success' });
    expect(allText(tree)).not.toContain(rating.error);
    expect([note(tree), isPicked(tree), isRated(tree)]).toEqual(['', false, false]);
    expect(track).toHaveBeenCalledTimes(1);
    expect(mockList).toHaveBeenCalledTimes(2);

    await pick(tree, features.goals);
    expect(allText(tree)).toContain(rating.recent);
    await press(tree, rating.send, 'button');
    expect(mockPost).toHaveBeenCalledTimes(1);
  });

  test.each(WRONG_SHAPES)('%s: a failed send, the answer kept and nothing recorded', async (_shape, reply) => {
    const { tree, track } = await rate(reply);
    expect(allText(tree)).toContain(rating.error);
    expect([note(tree), isPicked(tree), isRated(tree)]).toEqual(['Hard to edit', true, true]);
    expect(sendButton(tree).props.accessibilityState.disabled).toBe(false);
    expect(save).not.toHaveBeenCalled();
    expect(track).not.toHaveBeenCalled();
    expect(useToastStore.getState().current).toBeNull();
    expect(mockList).toHaveBeenCalledTimes(1);
  });
});

test('a rating reply in the same account shows the sent toast', async () => {
  const tree = await render();
  await pick(tree, features.goals);
  await press(tree, rating.send, 'button');
  expect(useToastStore.getState().current).toMatchObject({ message: rating.sent, tone: 'success' });
});

describe('My feedback', () => {
  const loading = (tree: Tree) => findAll(tree, (p) => p.testID === 'my-feedback-loading').length > 0;

  test('shows loading until the read settles', async () => {
    let finish: (v: unknown[]) => void = () => undefined;
    mockList.mockReturnValueOnce(new Promise((r) => (finish = r)));
    const tree = await render();
    expect(loading(tree)).toBe(true);
    await act(async () => finish([]));
    await flush();
    expect(loading(tree)).toBe(false);
  });

  test('empty', async () => {
    const text = allText(await render());
    expect(text).toContain(mine.emptyTitle);
    expect(text).toContain(mine.emptyBody);
  });

  test('an error can be retried', async () => {
    mockList.mockRejectedValueOnce(new Error('offline'));
    const tree = await render();
    expect(allText(tree)).toContain(mine.error);
    expect(allText(tree)).not.toContain(mine.emptyTitle);
    await act(async () => {
      findAll(tree, (p) => p.message === mine.error)[0].props.onRetry();
    });
    await flush();
    expect(allText(tree)).not.toContain(mine.error);
    expect(mockList).toHaveBeenCalledTimes(2);
  });

  test('lists messages and ratings, an unknown feature by its key, and no leaving reasons', async () => {
    const at = new Date(NOW).toISOString();
    mockList.mockResolvedValue([
      { id: '1', kind: 'feature_rating', feature: 'photo_scan', rating: 'up', message: 'Fast', created_at: at },
      { id: '2', kind: 'feature_rating', feature: 'future_thing', rating: 'down', message: null, created_at: at },
      { id: '3', kind: 'message', category: 'idea', message: 'Add a widget', created_at: at },
      { id: '4', kind: 'message', category: 'account', message: 'leaving_reason:too_expensive', created_at: at },
    ]);
    const text = allText(await render());
    expect(text).toContain(`${features.photo_scan} · ${rating.up}`);
    expect(text).toContain('Fast');
    expect(text).toContain(`future_thing · ${rating.down}`);
    expect(text).toContain('Add a widget');
    expect(text).not.toContain('leaving_reason');
  });
});

describe('My feedback answers', () => {
  const at = new Date(NOW).toISOString();
  const MESSAGE = { id: '1', kind: 'message', category: 'idea', message: 'Add a widget', feature: null, rating: null, created_at: at };
  const RATING = { id: '2', kind: 'feature_rating', category: null, message: null, feature: 'goals', rating: 'up', created_at: at };

  const expectFailed = (tree: Tree) => {
    const text = allText(tree);
    expect(text).toContain(mine.error);
    expect(text).not.toContain(mine.emptyTitle);
    expect(text).not.toContain(MESSAGE.message);
  };

  test.each<[string, unknown]>([
    ['null', null],
    ['an object', { items: [MESSAGE] }],
    ['an empty object', {}],
    ['a null row', [MESSAGE, null]],
    ['a text row', [MESSAGE, 'Add a widget']],
    ['a row with no id', [{ ...MESSAGE, id: undefined }]],
    ['a row with no date', [{ ...MESSAGE, created_at: undefined }]],
    ['a row of an unknown kind', [MESSAGE, { ...MESSAGE, kind: 'survey' }]],
    ['a message with no category', [{ ...MESSAGE, category: null }]],
    ['a message with no text', [{ ...MESSAGE, message: null }]],
    ['a rating with no feature', [{ ...RATING, feature: null }]],
    ['a rating with no thumb', [{ ...RATING, rating: null }]],
    ['a note that is an object', [{ ...RATING, message: {} }]],
  ])('%s: an error, not the empty state', async (_label, answer) => {
    mockList.mockResolvedValueOnce(answer);
    expectFailed(await render());
  });

  async function renderHeld() {
    let answer: (rows: unknown[]) => void = () => undefined;
    mockList.mockReturnValueOnce(new Promise((r) => (answer = r)));
    const tree = await render();
    return {
      tree,
      answer: async (rows: unknown[]) => {
        answer(rows);
        await flush();
      },
    };
  }

  describe.each(LEAVING)('late, after a %s', (_label, leave) => {
    test.each<[string, unknown[]]>([
      ['rows', [MESSAGE]],
      ['no rows', []],
    ])('%s: dropped, and read again', async (_kind, rows) => {
      const { tree, answer } = await renderHeld();
      mockList.mockReturnValueOnce(new Promise(() => {}));
      await act(leave);
      await answer(rows);
      const text = allText(tree);
      expect(text).not.toContain(mine.error);
      expect(text).not.toContain(mine.emptyTitle);
      expect(text).not.toContain(MESSAGE.message);
      expect(findAll(tree, (p) => p.testID === 'my-feedback-loading').length).toBeGreaterThan(0);
    });
  });

  test('late in the same account, as the server sends them: shown', async () => {
    const { tree, answer } = await renderHeld();
    await setQueueAccount('user-a');
    await answer([MESSAGE, RATING]);
    const text = allText(tree);
    expect(text).toContain(MESSAGE.message);
    expect(text).toContain(`${features.goals} · ${rating.up}`);
    expect(text).not.toContain(mine.error);
  });
});

describe('feature_rated', () => {
  const NOTE = 'Slow in low light';
  // Everything analytics sends for one rating with a note and the device fields,
  // with the real analytics module over the mocked API.
  async function eventsAfterSend(analyticsOn: boolean) {
    useSettingsStore.getState().setAnalyticsEnabled(analyticsOn);
    await analytics.__resetForTests();
    const tree = await render();
    await act(async () => {
      byLabel(tree, en.feedback.includeDevice, 'switch').props.onValueChange(true);
    });
    await pick(tree, features.barcode_scan);
    await typeNote(tree, NOTE);
    await press(tree, rating.send, 'button');
    await analytics.flushAnalytics();
    expect(mockPost).toHaveBeenCalledWith(expect.objectContaining({ note: NOTE }));
    return mockEvents.mock.calls.flatMap(([events]) => events as { name: string; properties: Record<string, unknown> }[]);
  }
  afterEach(() => useSettingsStore.getState().setAnalyticsEnabled(false));

  test('analytics on: a saved rating sends exactly the feature and rating, once', async () => {
    const track = jest.spyOn(analytics, 'track');
    const events = await eventsAfterSend(true);
    expect(track.mock.calls).toEqual([['feature_rated', { feature: 'barcode_scan', rating: 'down' }]]);
    expect(events.map((e) => e.name)).toEqual(['feature_rated']);
    const { app_version: _v, build: _b, git_sha: _g, ...own } = events[0].properties;
    expect(own).toEqual({ feature: 'barcode_scan', rating: 'down' });
  });

  test('analytics off: nothing is sent', async () => {
    expect(await eventsAfterSend(false)).toEqual([]);
  });

  test('the note never reaches analytics', async () => {
    const events = await eventsAfterSend(true);
    expect(events).toHaveLength(1);
    expect(JSON.stringify(events)).not.toContain(NOTE);
  });

  test('a rating that was not saved is not counted', async () => {
    mockPost.mockRejectedValueOnce(new Error('offline'));
    expect(await eventsAfterSend(true)).toEqual([]);
  });
});
