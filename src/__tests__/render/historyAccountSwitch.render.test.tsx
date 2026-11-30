// PHASE4_ROWS.md row 31, item 16: Meal history (src/app/food/history.tsx) shows only the account
// signed in. Real screen and queue; the two reads are mocked.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import MealHistoryScreen from '@/app/food/history';
import { SkeletonList } from '@/components/display/LoadingSkeleton';
import { api } from '@/lib/api';
import { formatCalories } from '@/lib/formatting';
import en from '@/lib/i18n/locales/en.json';
import { closeQueueSession, setQueueAccount } from '@/lib/offline/queue';
import { setItem } from '@/lib/storage/secureStore';
import { act, buttonWithTitle, findAll, renderScreen, unmountAll } from './helpers';

jest.mock('@/lib/api', () => {
  const actual = jest.requireActual('@/lib/api');
  return {
    ...actual,
    api: { ...actual.api, gym: { listSessions: jest.fn() }, foodLogs: { summary: jest.fn() } },
  };
});

jest.mock('@/lib/storage/secureStore', () => ({
  ...jest.requireActual('@/lib/storage/secureStore'),
  setItem: jest.fn().mockResolvedValue(true),
}));

jest.mock('@/components/display/LoadingSkeleton', () => ({
  Skeleton: () => null,
  SkeletonCard: () => null,
  SkeletonList: () => null,
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const KCAL_A = 1111;
const KCAL_B = 2222;
const LEAVING: [string, () => Promise<void>][] = [
  ['a switch to B', () => setQueueAccount('user-b')],
  ['a sign-out', closeQueueSession],
];

const listSessions = api.gym.listSessions as jest.Mock;
const summary = api.foodLogs.summary as jest.Mock;

type Tree = ReturnType<typeof renderScreen>;

const settleAfter = (step: () => unknown) =>
  act(async () => {
    await step();
    await new Promise((r) => setImmediate(r));
  });

/** The next read's sessions stay on the wire until they are answered or fail. */
function holdSessions() {
  let answer: () => void = () => undefined;
  let fail: () => void = () => undefined;
  listSessions.mockReturnValueOnce(
    new Promise((resolve, reject) => {
      answer = () => resolve([]);
      fail = () => reject(new Error('offline'));
    }),
  );
  return { answer: () => answer(), fail: () => fail() };
}

const answerDays = (kcal: number) => summary.mockResolvedValue({ calories: kcal });

async function render() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <MealHistoryScreen />
    </SafeAreaProvider>,
  );
  await settleAfter(() => undefined);
  return tree;
}

const hasText = (tree: Tree, text: string) => findAll(tree, (p) => p.children === text).length > 0;

function expectLoading(tree: Tree) {
  expect(tree.root.findAllByType(SkeletonList)).toHaveLength(1);
  for (const text of [formatCalories(KCAL_A), en.history.loadFailed, en.history.emptyTitle]) {
    expect(hasText(tree, text)).toBe(false);
  }
}

async function expectOnlyB(tree: Tree, readOfB: ReturnType<typeof holdSessions>) {
  expectLoading(tree);
  answerDays(KCAL_B);
  await settleAfter(readOfB.answer);
  expect(hasText(tree, formatCalories(KCAL_B))).toBe(true);
  expect(hasText(tree, formatCalories(KCAL_A))).toBe(false);
}

beforeEach(async () => {
  listSessions.mockReset().mockResolvedValue([]);
  summary.mockReset();
  answerDays(KCAL_A);
  await setQueueAccount('user-a');
});

afterEach(async () => {
  unmountAll();
  await setQueueAccount(null);
});

describe.each(LEAVING)('%s', (_label, leave) => {
  test("after A's answer: it was shown, and goes", async () => {
    const tree = await render();
    expect(hasText(tree, formatCalories(KCAL_A))).toBe(true);

    const readOfB = holdSessions();
    await settleAfter(leave);
    await expectOnlyB(tree, readOfB);
  });

  test.each(['answer', 'fail'] as const)("before A's %s: it is dropped", async (end) => {
    const readOfA = holdSessions();
    const tree = await render();
    const readOfB = holdSessions();
    await settleAfter(leave);
    await settleAfter(readOfA[end]);
    await expectOnlyB(tree, readOfB);
  });

  test("between A's sessions and A's days: both are dropped", async () => {
    let answerA: (day: { calories: number }) => void = () => undefined;
    summary.mockReturnValue(new Promise((resolve) => (answerA = resolve)));
    const tree = await render();
    const readOfB = holdSessions();
    await settleAfter(leave);
    await settleAfter(() => answerA({ calories: KCAL_A }));
    await expectOnlyB(tree, readOfB);
  });

  test("after A's read failed: the error goes", async () => {
    holdSessions().fail();
    const tree = await render();
    expect(hasText(tree, en.history.loadFailed)).toBe(true);

    const readOfB = holdSessions();
    await settleAfter(leave);
    await expectOnlyB(tree, readOfB);
  });

  test.each([0, 1, 2, 3, 4, 5, 6, 8, 12])("%i microtasks after A's answer, in the same tick: only B is left", async (ticks) => {
    const readOfA = holdSessions();
    const tree = await render();
    const readOfB = holdSessions();
    await settleAfter(async () => {
      readOfA.answer();
      for (let i = 0; i < ticks; i++) await Promise.resolve();
      await leave();
    });
    await expectOnlyB(tree, readOfB);
  });
});

test.each(['answer', 'fail'] as const)("A's %s while the queue still stores the switch to B changes nothing", async (end) => {
  const readOfA = holdSessions();
  const tree = await render();
  let store: (isSaved: boolean) => void = () => undefined;
  jest.mocked(setItem).mockReturnValueOnce(new Promise((resolve) => (store = resolve)));
  let switching: Promise<void> | undefined;
  await settleAfter(() => {
    switching = setQueueAccount('user-b');
  });
  await settleAfter(readOfA[end]);
  expectLoading(tree);

  const readOfB = holdSessions();
  await settleAfter(() => {
    store(true);
    return switching;
  });
  await expectOnlyB(tree, readOfB);
});

test('in the same account, a late answer is shown', async () => {
  const readOfA = holdSessions();
  const tree = await render();
  expectLoading(tree);
  await settleAfter(() => setQueueAccount('user-a'));
  await settleAfter(readOfA.answer);
  expect(hasText(tree, formatCalories(KCAL_A))).toBe(true);
});

test('in the same account, Try again and a refresh read again', async () => {
  holdSessions().fail();
  const tree = await render();
  await settleAfter(() => {
    (buttonWithTitle(tree, en.errorState.retry)?.props.onPress as () => void)();
  });
  expect(hasText(tree, formatCalories(KCAL_A))).toBe(true);

  answerDays(KCAL_B);
  const refreshControl = () => findAll(tree, (p) => typeof p.onRefresh === 'function' && 'refreshing' in p)[0].props;
  await settleAfter(() => {
    (refreshControl().onRefresh as () => void)();
  });
  expect(hasText(tree, formatCalories(KCAL_B))).toBe(true);
  expect(refreshControl().refreshing).toBe(false);
});
