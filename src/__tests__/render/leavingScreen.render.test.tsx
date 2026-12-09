// Thinking of leaving (src/app/profile/leaving.tsx, Row 9). The summary comes
// from api.retention.summary (mocked here): a skeleton while it loads, an error
// with Try again for a failed or wrong-shaped answer, an empty state for a user with
// nothing logged, and the three counts otherwise. A late answer is dropped, and
// an account's counts and reason go with its session. One reason at a time, Keep my plan goes back. Sending the
// reason and Manage subscription are covered in leavingSendReason.render.test.tsx.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import LeavingScreen from '@/app/profile/leaving';
import type { RetentionSummary } from '@/lib/api';
import i18n from '@/lib/i18n';
import en from '@/lib/i18n/locales/en.json';
import { __resetForTests, closeQueueSession, setQueueAccount } from '@/lib/offline/queue';
import { act, allText, buttonWithTitle, findAll, renderScreen } from './helpers';

const mockSummary = jest.fn<Promise<unknown>, []>();
jest.mock('@/lib/api', () => ({ api: { retention: { summary: () => mockSummary() } } }));
// Skeleton needs reanimated's useReducedMotion, which this render environment
// lacks (same stand-in as gymStreakStripFootnote.render.test.tsx).
jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const L = en.subscription.leaving;
const SUMMARY: RetentionSummary = { meals_last_30_days: 1234, workouts_last_30_days: 14, current_streak_days: 6 };

const settle = () =>
  act(async () => {
    await new Promise((r) => setImmediate(r));
  });

async function render() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <LeavingScreen />
    </SafeAreaProvider>,
  );
  await settle();
  return tree;
}

type Tree = Awaited<ReturnType<typeof render>>;

const chip = (tree: Tree, label: string) =>
  findAll(tree, (p) => p.accessibilityLabel === label && p.accessibilityRole === 'checkbox')[0];
const checkedReasons = (tree: Tree) =>
  Object.values(L.reasons).filter((label) => chip(tree, label).props.accessibilityState.checked);
const tap = (tree: Tree, label: string) =>
  act(async () => {
    chip(tree, label).props.onPress();
  });

beforeEach(async () => {
  await __resetForTests();
  await setQueueAccount('user-a');
  mockSummary.mockReset().mockResolvedValue(SUMMARY);
});

test('shows a skeleton while the summary loads', async () => {
  mockSummary.mockReturnValue(new Promise(() => {}));
  const tree = await render();
  expect(findAll(tree, (p) => p.testID === 'leaving-loading')).not.toHaveLength(0);
  expect(allText(tree)).not.toContain(L.meals);
});

test('shows the real counts from the summary', async () => {
  const text = allText(await render());
  for (const s of [L.title, L.usageTitle, L.meals, L.workouts, L.streak, '1,234', '14', '6']) expect(text).toContain(s);
  expect(text).not.toContain(L.emptyTitle);
});

test('a user with nothing logged sees the empty state, not zeros', async () => {
  mockSummary.mockResolvedValue({ meals_last_30_days: 0, workouts_last_30_days: 0, current_streak_days: 0 });
  const text = allText(await render());
  expect(text).toContain(L.emptyTitle);
  expect(text).toContain(L.emptyBody);
  expect(text).not.toContain(L.meals);
});

test('a failed load shows an error, and Try again loads the counts', async () => {
  mockSummary.mockRejectedValueOnce(new Error('offline'));
  const tree = await render();
  expect(allText(tree)).toContain(en.errorState.title);
  expect(allText(tree)).not.toContain(L.meals);

  await act(async () => {
    buttonWithTitle(tree, L.tryAgain)!.props.onPress();
  });
  await settle();
  expect(mockSummary).toHaveBeenCalledTimes(2);
  expect(allText(tree)).toContain(L.meals);
  expect(allText(tree)).not.toContain(en.errorState.title);
});

test.each<[string, unknown]>([
  ['null', null],
  ['a list', [SUMMARY]],
  ['an empty object', {}],
  ['no meals', { ...SUMMARY, meals_last_30_days: undefined }],
  ['workouts that are null', { ...SUMMARY, workouts_last_30_days: null }],
  ['a streak that is text', { ...SUMMARY, current_streak_days: '6' }],
])('an answer of the wrong shape, %s, shows an error and not the empty state', async (_label, answer) => {
  mockSummary.mockResolvedValue(answer);
  const text = allText(await render());
  expect(text).toContain(en.errorState.title);
  expect(text).not.toContain(L.emptyTitle);
  expect(text).not.toContain(L.meals);
});

function hold() {
  let answer: (summary: RetentionSummary) => void = () => undefined;
  mockSummary.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
  return (summary: RetentionSummary) => {
    answer(summary);
    return settle();
  };
}

describe.each<[string, () => Promise<void>]>([
  ['sign out', closeQueueSession],
  ['account switch', () => setQueueAccount('user-b')],
])('a late answer, after a %s', (_label, leave) => {
  test.each<[string, RetentionSummary]>([
    ['counts', SUMMARY],
    ['nothing logged', { meals_last_30_days: 0, workouts_last_30_days: 0, current_streak_days: 0 }],
  ])('%s: dropped, and read again', async (_kind, summary) => {
    const answer = hold();
    const tree = await render();
    hold();
    await act(leave);
    await answer(summary);
    expect(mockSummary).toHaveBeenCalledTimes(2);
    const text = allText(tree);
    expect(text).not.toContain(en.errorState.title);
    expect(text).not.toContain(L.emptyTitle);
    expect(text).not.toContain(L.meals);
  });
});

test('an answer that comes later in the same account is shown', async () => {
  const answer = hold();
  const tree = await render();
  await setQueueAccount('user-a');
  await answer(SUMMARY);
  expect(allText(tree)).toContain('1,234');
  expect(allText(tree)).not.toContain(en.errorState.title);
});

test.each<[string, () => Promise<void>]>([
  ['a switch to B', () => setQueueAccount('user-b')],
  [
    'a sign-out, then a sign-in as B',
    async () => {
      await closeQueueSession();
      await setQueueAccount(null);
      await setQueueAccount('user-b');
    },
  ],
])("after %s, A's reason and counts are gone, and B's are shown", async (_label, leave) => {
  const tree = await render();
  await tap(tree, L.reasons.too_expensive);
  expect(checkedReasons(tree)).toEqual([L.reasons.too_expensive]);
  expect(allText(tree)).toContain('1,234');

  const answer = hold();
  await act(leave);
  expect(checkedReasons(tree)).toEqual([]);
  expect(buttonWithTitle(tree, L.send)!.props.disabled).toBe(true);
  expect(allText(tree)).not.toContain('1,234');

  await answer({ ...SUMMARY, meals_last_30_days: 77 });
  expect(allText(tree)).toContain('77');
  expect(allText(tree)).not.toContain('1,234');
});

test('the reason survey allows one choice at a time', async () => {
  const tree = await render();
  expect(checkedReasons(tree)).toEqual([]);
  await tap(tree, L.reasons.too_expensive);
  expect(checkedReasons(tree)).toEqual([L.reasons.too_expensive]);
  await tap(tree, L.reasons.not_working);
  expect(checkedReasons(tree)).toEqual([L.reasons.not_working]);
  await tap(tree, L.reasons.not_working);
  expect(checkedReasons(tree)).toEqual([]);
});

test('Keep my plan goes back', async () => {
  const tree = await render();
  await act(async () => {
    buttonWithTitle(tree, L.keepPlan)!.props.onPress();
  });
  expect(router.back).toHaveBeenCalled();
});

// Opened with nothing behind it (a link, a restored app), Keep my plan used to call back on
// an empty stack and do nothing, leaving the user on this screen.
test('Keep my plan with nothing to go back to lands on Profile', async () => {
  await act(async () => {
    await i18n.changeLanguage('en');
  });
  const canGoBack = jest.spyOn(router, 'canGoBack').mockReturnValue(false);
  try {
    const tree = await render();
    await act(async () => {
      buttonWithTitle(tree, L.keepPlan)!.props.onPress();
    });
    expect(router.replace).toHaveBeenCalledWith('/profile');
    expect(router.back).not.toHaveBeenCalled();
  } finally {
    canGoBack.mockRestore();
  }
});
