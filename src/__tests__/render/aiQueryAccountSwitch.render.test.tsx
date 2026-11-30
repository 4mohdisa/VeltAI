// PHASE4_ROWS.md row 31, items 14 and 16: Ask Lume (src/app/ai-query.tsx) belongs to the account that
// asked. Real screen, hook and queue; the api, the consent check and analytics are mocked.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import AIQueryScreen from '@/app/ai-query';
import { TypingIndicator } from '@/components/ai';
import { useToastStore } from '@/components/display/toastStore';
import { hasAiConsent } from '@/lib/ai/consent';
import { track } from '@/lib/analytics';
import { ApiError } from '@/lib/api';
import en from '@/lib/i18n/locales/en.json';
import { closeQueueSession, setQueueAccount } from '@/lib/offline/queue';
import { setItem } from '@/lib/storage/secureStore';
import { act, allText, findAll, renderScreen, unmountAll } from './helpers';

const mockQuery = jest.fn();
jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  api: {
    ...jest.requireActual('@/lib/api').api,
    ai: { query: (...args: unknown[]) => mockQuery(...args) },
  },
}));

jest.mock('@/lib/ai/consent', () => ({ hasAiConsent: jest.fn() }));
jest.mock('@/lib/storage/secureStore', () => ({
  ...jest.requireActual('@/lib/storage/secureStore'),
  setItem: jest.fn().mockResolvedValue(true),
}));
jest.mock('@/lib/analytics', () => ({ ...jest.requireActual('@/lib/analytics'), track: jest.fn() }));
jest.mock('@/components/display/LoadingSkeleton', () => ({
  Skeleton: () => null,
  SkeletonList: () => null,
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const QUESTION = 'Is my iron low?';
const ANSWER = 'Your iron is low this week.';
const LEAVING: [string, () => Promise<void>][] = [
  ['an account switch', () => setQueueAccount('user-b')],
  ['a sign-out', closeQueueSession],
];

type Tree = ReturnType<typeof renderScreen>;

const render = () =>
  renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <AIQueryScreen />
    </SafeAreaProvider>,
  );

const input = (tree: Tree) => findAll(tree, (p) => p.accessibilityLabel === en.aiQuery.inputLabel)[0].props;

const type = (tree: Tree, text: string) => act(() => (input(tree).onChangeText as (v: string) => void)(text));

const settleAfter = (step: () => unknown) =>
  act(async () => {
    await step();
    await new Promise((r) => setImmediate(r));
  });

const send = (tree: Tree) =>
  settleAfter(() => {
    (findAll(tree, (p) => p.accessibilityLabel === en.feedback.send)[0].props.onPress as () => void)();
  });

async function ask(tree: Tree) {
  type(tree, QUESTION);
  await send(tree);
}

/** As the screen opens: nothing asked, typed, loading or refused. */
function expectFresh(tree: Tree) {
  expect(allText(tree)).toContain(en.aiQuery.emptyPrompt);
  expect(allText(tree)).not.toContain(QUESTION);
  expect(allText(tree)).not.toContain(ANSWER);
  expect(allText(tree)).not.toContain(en.aiQuery.unavailableTitle);
  expect(tree.root.findAllByType(TypingIndicator)).toHaveLength(0);
  expect(input(tree)).toMatchObject({ value: '', editable: true });
}

beforeEach(async () => {
  mockQuery.mockReset();
  jest.mocked(hasAiConsent).mockReset().mockResolvedValue(true);
  jest.mocked(track).mockClear();
  useToastStore.setState({ current: null });
  await setQueueAccount('user-a');
});

afterEach(async () => {
  unmountAll();
  await setQueueAccount(null);
});

describe.each(LEAVING)('after %s', (_label, leave) => {
  test('an answer is gone, and the visit is counted once', async () => {
    mockQuery.mockResolvedValueOnce({ answer: ANSWER });
    const tree = render();
    await ask(tree);
    expect(allText(tree)).toContain(ANSWER);

    await settleAfter(leave);
    expectFresh(tree);
    expect(track).toHaveBeenCalledTimes(1);
  });

  test('a question not sent yet is gone', async () => {
    const tree = render();
    type(tree, QUESTION);
    await settleAfter(leave);
    expectFresh(tree);
  });

  test('the unavailable state is gone', async () => {
    mockQuery.mockRejectedValueOnce(new TypeError('Network request failed'));
    const tree = render();
    await ask(tree);
    expect(allText(tree)).toContain(en.aiQuery.unavailableTitle);
    await settleAfter(leave);
    expectFresh(tree);
  });

  test.each([
    ['answered', (answer: (v: unknown) => void) => answer({ answer: ANSWER })],
    ['refused by the daily limit', (_: unknown, fail: (e: Error) => void) => fail(new ApiError(429, 'No more.', { code: 'ai_daily_limit_reached' }))],
  ])('a question still open does not hold the screen, and counts for nothing when %s', async (_outcome, end) => {
    let answer: (v: unknown) => void = () => undefined;
    let fail: (e: Error) => void = () => undefined;
    mockQuery.mockReturnValueOnce(
      new Promise((resolve, reject) => {
        answer = resolve;
        fail = reject;
      }),
    );
    const tree = render();
    await ask(tree);
    expect(tree.root.findAllByType(TypingIndicator)).toHaveLength(1);

    await settleAfter(leave);
    expectFresh(tree);
    await settleAfter(() => end(answer, fail));
    expectFresh(tree);
    expect(useToastStore.getState().current).toBeNull();
  });

  test.each([true, false])('a question whose consent read (%s) comes late is not sent, and opens nothing', async (ok) => {
    let answer: (ok: boolean) => void = () => undefined;
    jest.mocked(hasAiConsent).mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
    const tree = render();
    await ask(tree);
    await settleAfter(leave);
    await settleAfter(() => answer(ok));
    expect(mockQuery).not.toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
    expectFresh(tree);
  });
});

// Between the session check on an answer and the screen's own use of it, and before the queue
// has stored the switch and told the screen.
test.each([0, 1, 2, 3, 4, 5])('an answer %i microtasks before the switch is never shown to B', async (ticks) => {
  let answer: (v: unknown) => void = () => undefined;
  mockQuery.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
  const tree = render();
  await ask(tree);

  let store: (isSaved: boolean) => void = () => undefined;
  jest.mocked(setItem).mockReturnValueOnce(new Promise((resolve) => (store = resolve)));
  let switching: Promise<void> | undefined;
  await settleAfter(async () => {
    answer({ answer: ANSWER });
    for (let i = 0; i < ticks; i++) await Promise.resolve();
    switching = setQueueAccount('user-b');
  });
  expect(allText(tree)).not.toContain(ANSWER);

  await settleAfter(() => {
    store(true);
    return switching;
  });
  expectFresh(tree);
});
