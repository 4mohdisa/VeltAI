// PHASE4_ROWS.md row 14a: the chip above the tab bar after a feature is used
// (src/components/feedback/FeatureFeedbackHost.tsx), with the real chip,
// throttle and toast store. The prompt store and the API are mocked; the clock
// is fixed.
import { usePathname } from 'expo-router';
import { DeviceEventEmitter, Keyboard } from 'react-native';

import { FeatureFeedbackChip } from '@/components/feedback/FeatureFeedbackChip';
import { FeatureFeedbackHost } from '@/components/feedback/FeatureFeedbackHost';
import { showToast, useToastStore } from '@/components/display/toastStore';
import * as analytics from '@/lib/analytics';
import { api } from '@/lib/api';
import { loadFeedbackPromptState, saveFeedbackPromptState } from '@/lib/feedback/promptStore';
import { recordFeatureUse, useFeatureUse } from '@/lib/feedback/featureUse';
import { INITIAL_FEEDBACK_PROMPT_STATE, type FeedbackPromptState } from '@/lib/feedback/throttle';
import { __resetForTests, closeQueueSession, setQueueAccount } from '@/lib/offline/queue';
import { useSettingsStore } from '@/lib/settings/store';
import en from '@/lib/i18n/locales/en.json';
import { act, allText, findAll, renderScreen } from './render/helpers';

jest.mock('expo-router', () => ({ router: {}, usePathname: jest.fn() }));
jest.mock('@/lib/feedback/promptStore', () => ({
  loadFeedbackPromptState: jest.fn(),
  saveFeedbackPromptState: jest.fn(),
}));

const NOW = Date.UTC(2026, 10, 30, 9, 0, 0);
const DAY = 24 * 60 * 60 * 1000;
const chip = en.feedback.chip;
const load = jest.mocked(loadFeedbackPromptState);
const path = jest.mocked(usePathname);
const ready = (over: Partial<FeedbackPromptState> = {}): FeedbackPromptState => ({
  ...INITIAL_FEEDBACK_PROMPT_STATE,
  sessionCount: 2,
  ...over,
});

const flush = () => act(async () => new Promise((r) => setImmediate(r)));
const host = (menuOpen = false) => <FeatureFeedbackHost bottom={90} menuOpen={menuOpen} />;

async function render(menuOpen = false) {
  const tree = renderScreen(host(menuOpen));
  await flush();
  return tree;
}
const asks = (tree: ReturnType<typeof renderScreen>) => allText(tree).includes(chip.question);

async function press(tree: ReturnType<typeof renderScreen>, label: string) {
  const control = findAll(tree, (p) => p.accessibilityLabel === label && typeof p.onPress === 'function')[0];
  await act(async () => (control.props.onPress as () => void)());
  await flush();
}

let now: jest.SpyInstance;
beforeEach(async () => {
  await __resetForTests();
  await setQueueAccount('user-a');
  now = jest.spyOn(Date, 'now').mockReturnValue(NOW);
  path.mockReturnValue('/food');
  load.mockReset().mockResolvedValue(ready());
  jest.mocked(saveFeedbackPromptState).mockReset().mockResolvedValue(true);
  useFeatureUse.getState().reset();
  useToastStore.getState().dismiss();
});
afterEach(() => jest.restoreAllMocks());

test('nothing shows before a feature is used; the chip names the feature after', async () => {
  const tree = await render();
  expect(tree.toJSON()).toBeNull();
  act(() => recordFeatureUse('food_logging'));
  await flush();
  expect(allText(tree)).toContain(`${en.feedback.features.food_logging} · ${chip.question}`);
});

test('hidden in the first session', async () => {
  load.mockResolvedValue(ready({ sessionCount: 1 }));
  recordFeatureUse('food_logging');
  expect(asks(await render())).toBe(false);
});

test('the same feature stays throttled for 30 days, then may ask again', async () => {
  load.mockResolvedValue(ready({ lastPromptAt: NOW, lastPromptByFeature: { goals: NOW } }));
  const tree = await render();
  for (const [elapsed, shown] of [[0, false], [30 * DAY - 1, false], [30 * DAY, true]] as const) {
    now.mockReturnValue(NOW + elapsed);
    act(() => recordFeatureUse('goals'));
    await flush();
    expect(asks(tree)).toBe(shown);
  }
});

test('another feature waits out the one prompt a day', async () => {
  load.mockResolvedValue(ready({ lastPromptAt: NOW, lastPromptByFeature: { goals: NOW } }));
  const tree = await render();
  for (const [elapsed, shown] of [[DAY - 1, false], [DAY, true]] as const) {
    now.mockReturnValue(NOW + elapsed);
    act(() => recordFeatureUse('streaks'));
    await flush();
    expect(asks(tree)).toBe(shown);
  }
});

test.each(['/', '/food', '/gym'])('shows on the tab %s', async (tab) => {
  path.mockReturnValue(tab);
  recordFeatureUse('food_logging');
  expect(asks(await render())).toBe(true);
});

test.each(['/food/add', '/gym/session', '/profile/goals', '/ai-query'])('hidden on %s, shown back on a tab', async (screen) => {
  path.mockReturnValue(screen);
  recordFeatureUse('food_logging');
  const tree = await render();
  expect(asks(tree)).toBe(false);
  path.mockReturnValue('/');
  act(() => tree.update(host()));
  await flush();
  expect(asks(tree)).toBe(true);
});

test('hidden while the add menu is open', async () => {
  recordFeatureUse('food_logging');
  expect(asks(await render(true))).toBe(false);
});

test('waits for a toast to go', async () => {
  showToast({ message: 'Added' });
  recordFeatureUse('food_logging');
  const tree = await render();
  expect(asks(tree)).toBe(false);
  act(() => useToastStore.getState().dismiss());
  await flush();
  expect(asks(tree)).toBe(true);
});

test('hidden while the keyboard is up', async () => {
  const listeners: Record<string, () => void> = {};
  jest.spyOn(Keyboard, 'addListener').mockImplementation((event, cb) => {
    listeners[event] = cb as () => void;
    return DeviceEventEmitter.addListener('unused', () => undefined);
  });
  const tree = await render();
  act(() => listeners.keyboardDidShow());
  act(() => recordFeatureUse('food_logging'));
  await flush();
  expect(asks(tree)).toBe(false);
  act(() => listeners.keyboardDidHide());
  await flush();
  expect(asks(tree)).toBe(true);
});

test.each([
  ['sent', undefined, en.feedback.rating.sent],
  ['not sent', new Error('offline'), en.feedback.rating.error],
])('a thumb posts the feature and rating only, and says it was %s', async (_label, failure, message) => {
  const post = jest.spyOn(api.feedback, 'post');
  if (failure) post.mockRejectedValue(failure);
  else post.mockResolvedValue({ id: 'f1' });
  recordFeatureUse('photo_scan');
  const tree = await render();
  await press(tree, chip.thumbsDown);
  await press(tree, chip.skip);
  expect(post.mock.calls).toEqual([[{ kind: 'feature_rating', feature: 'photo_scan', rating: 'down' }]]);
  expect(useToastStore.getState().current?.message).toBe(message);
  expect(asks(tree)).toBe(false);
});

describe('the reply to a thumb', () => {
  async function thumbAndHold() {
    let land: (reply: unknown) => void = () => undefined;
    jest.spyOn(api.feedback, 'post').mockReturnValue(new Promise((r) => (land = r as typeof land)));
    const track = jest.spyOn(analytics, 'track');
    recordFeatureUse('photo_scan');
    const tree = await render();
    await press(tree, chip.thumbsUp);
    await press(tree, chip.skip);
    return async (reply: unknown) => {
      land(reply);
      await flush();
      return { toast: useToastStore.getState().current?.message, tracked: track.mock.calls.length };
    };
  }
  const SAVED = { id: 'f1' };

  test('late in the same account: says it was sent', async () => {
    const land = await thumbAndHold();
    await act(() => setQueueAccount('user-a'));
    expect(await land(SAVED)).toEqual({ toast: en.feedback.rating.sent, tracked: 1 });
  });

  describe.each([
    ['sign out', closeQueueSession],
    ['switch of account', () => setQueueAccount('user-b')],
  ])('after a %s', (_label, leave) => {
    test.each<[string, () => unknown]>([
      ['a saved rating', () => SAVED],
      ['a failure', () => Promise.reject(new Error('offline'))],
      ['a wrong-shaped reply', () => ({})],
    ])('%s is dropped: no toast, not counted', async (_kind, reply) => {
      const land = await thumbAndHold();
      await act(async () => {
        await leave();
      });
      expect(await land(reply())).toEqual({ toast: undefined, tracked: 0 });
    });
  });

  test.each<[string, unknown]>([
    ['null', null],
    ['a list', [SAVED]],
    ['an empty object', {}],
    ['an id that is a number', { id: 1 }],
  ])('%s is a failed send, not a saved one', async (_label, reply) => {
    const land = await thumbAndHold();
    expect(await land(reply)).toEqual({ toast: en.feedback.rating.error, tracked: 0 });
  });
});

describe('after a malformed reply to a thumb', () => {
  async function thumb(reply: unknown, beforeReply: () => Promise<unknown> = async () => undefined) {
    let land: (reply: unknown) => void = () => undefined;
    const post = jest.spyOn(api.feedback, 'post').mockReturnValueOnce(new Promise((r) => (land = r as typeof land)));
    recordFeatureUse('photo_scan');
    const tree = await render();
    await press(tree, chip.thumbsUp);
    await press(tree, chip.skip);
    await act(async () => {
      await beforeReply();
    });
    land(reply);
    await flush();
    const toast = useToastStore.getState().current?.message;
    act(() => useToastStore.getState().dismiss());
    act(() => recordFeatureUse('photo_scan'));
    await flush();
    return { tree, post, toast };
  }

  test('in the same account: the same rating can be sent again', async () => {
    const { tree, post, toast } = await thumb({});
    expect(toast).toBe(en.feedback.rating.error);
    post.mockResolvedValueOnce({ id: 'f1' });
    await press(tree, chip.thumbsUp);
    await press(tree, chip.skip);
    expect(post).toHaveBeenCalledTimes(2);
    expect(post.mock.calls[1]).toEqual(post.mock.calls[0]);
    expect(useToastStore.getState().current?.message).toBe(en.feedback.rating.sent);
  });

  test.each<[string, unknown]>([
    ['no id', {}],
    ['a numeric id', { id: 1 }],
  ])('with %s, after a sign out: dropped, and the chip can ask again', async (_label, reply) => {
    const { tree, toast } = await thumb(reply, closeQueueSession);
    expect(toast).toBeUndefined();
    expect(asks(tree)).toBe(true);
  });
});

describe('what the chip is told of a send', () => {
  async function rate(post: () => Promise<{ id: string }>) {
    jest.spyOn(api.feedback, 'post').mockImplementation(post);
    recordFeatureUse('photo_scan');
    const tree = await render();
    let result: unknown;
    await act(async () => {
      result = await tree.root.findByType(FeatureFeedbackChip).props.onRate('up');
    });
    return { result, toast: useToastStore.getState().current?.message };
  }

  test('a successful send resolves true', async () => {
    expect(await rate(async () => ({ id: 'f1' }))).toEqual({ result: true, toast: en.feedback.rating.sent });
  });

  test('a failed send resolves false', async () => {
    expect(await rate(() => Promise.reject(new Error('offline')))).toEqual({ result: false, toast: en.feedback.rating.error });
  });

  test('a failure dropped after a sign out is not a failed send: resolves true, with no toast', async () => {
    const leaveAndFail = async () => {
      await new Promise((r) => setImmediate(r));
      await closeQueueSession();
      throw new Error('offline');
    };
    expect(await rate(leaveAndFail)).toEqual({ result: true, toast: undefined });
  });
});

describe('feature_rated', () => {
  const NOTE = 'My private note';
  // Everything analytics sends for a thumb, with the real analytics module over a mocked API.
  async function eventsAfterThumb(analyticsOn: boolean, failure?: Error) {
    useSettingsStore.getState().setAnalyticsEnabled(analyticsOn);
    await analytics.__resetForTests();
    const post = jest.spyOn(api.feedback, 'post');
    if (failure) post.mockRejectedValue(failure);
    else post.mockResolvedValue({ id: 'f1', note: NOTE } as Awaited<ReturnType<typeof api.feedback.post>>);
    const sent = jest.spyOn(api.analytics, 'events').mockResolvedValue({ accepted: 1 });
    recordFeatureUse('photo_scan');
    const tree = await render();
    await press(tree, chip.thumbsUp);
    await press(tree, chip.skip);
    await analytics.flushAnalytics();
    return sent.mock.calls.flatMap(([events]) => events);
  }
  afterEach(() => useSettingsStore.getState().setAnalyticsEnabled(false));

  test('a thumb tracks exactly the feature and rating, once', async () => {
    const track = jest.spyOn(analytics, 'track');
    const events = await eventsAfterThumb(true);
    expect(track.mock.calls).toEqual([['feature_rated', { feature: 'photo_scan', rating: 'up' }]]);
    expect(events).toEqual([expect.objectContaining({ name: 'feature_rated' })]);
    const { app_version: _v, build: _b, git_sha: _g, ...own } = events[0].properties ?? {};
    expect(own).toEqual({ feature: 'photo_scan', rating: 'up' });
  });

  test('a thumbs down with a note posts the note, and the event carries only the feature and rating', async () => {
    useSettingsStore.getState().setAnalyticsEnabled(true);
    const post = jest.spyOn(api.feedback, 'post').mockResolvedValue({ id: 'f1' } as Awaited<ReturnType<typeof api.feedback.post>>);
    const track = jest.spyOn(analytics, 'track');
    recordFeatureUse('photo_scan');
    const tree = await render();
    await press(tree, chip.thumbsDown);
    await press(tree, chip.reasons.slow);
    await act(async () => {
      findAll(tree, (p) => p.accessibilityLabel === chip.noteLabel && typeof p.onChangeText === 'function')[0].props.onChangeText(NOTE);
    });
    await press(tree, chip.send);
    expect(post.mock.calls).toEqual([
      [{ kind: 'feature_rating', feature: 'photo_scan', rating: 'down', note: `${chip.reasons.slow}\n${NOTE}` }],
    ]);
    expect(track.mock.calls).toEqual([['feature_rated', { feature: 'photo_scan', rating: 'down' }]]);
  });

  test('nothing is sent with analytics off', async () => {
    expect(await eventsAfterThumb(false)).toEqual([]);
  });

  test('note text never reaches the event', async () => {
    const events = await eventsAfterThumb(true);
    expect(events).toHaveLength(1);
    expect(JSON.stringify(events)).not.toContain(NOTE);
  });

  test('a rating that was not saved is not counted', async () => {
    expect(await eventsAfterThumb(true, new Error('offline'))).toEqual([]);
  });
});

test('dismiss hides it and sends nothing', async () => {
  const post = jest.spyOn(api.feedback, 'post');
  recordFeatureUse('photo_scan');
  const tree = await render();
  await press(tree, chip.dismiss);
  expect(asks(tree)).toBe(false);
  expect(post).not.toHaveBeenCalled();
});
