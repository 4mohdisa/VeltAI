// PHASE4_ROWS.md row 31, item 16: Scan accuracy (src/app/profile/scan-calibration.tsx) shows only
// the account signed in. Real screen and queue; the read is mocked.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import ScanCalibrationScreen from '@/app/profile/scan-calibration';
import { Skeleton } from '@/components/display/LoadingSkeleton';
import en from '@/lib/i18n/locales/en.json';
import { closeQueueSession, setQueueAccount } from '@/lib/offline/queue';
import { setItem } from '@/lib/storage/secureStore';
import type { ScanCalibration } from '@/lib/types';
import { act, allText, buttonWithTitle, renderScreen, unmountAll } from './helpers';

const mockCalibration = jest.fn();
jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  api: { scan: { calibration: () => mockCalibration() } },
}));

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
const copy = en.settings.scanCalibration;

const calibration = (food: string): ScanCalibration => ({
  factors: [{ food_name: food, multiplier: 1.2, sample_count: 4 }],
  accuracy_summary: {
    total_scans: 10,
    corrected_count: 3,
    avg_correction_magnitude: 0.1,
    most_underestimated: [food],
    most_overestimated: [],
  },
});
const FOOD_A = 'Rice of A';
const FOOD_B = 'Oats of B';

type Tree = ReturnType<typeof renderScreen>;

const settleAfter = (step: () => unknown) =>
  act(async () => {
    await step();
    await new Promise((r) => setImmediate(r));
  });

/** The next read stays on the wire until it is answered or fails. */
function hold() {
  let answer: (body: ScanCalibration) => void = () => undefined;
  let fail: () => void = () => undefined;
  mockCalibration.mockReturnValueOnce(
    new Promise((resolve, reject) => {
      answer = resolve;
      fail = () => reject(new Error('offline'));
    }),
  );
  return { answer: (body: ScanCalibration) => answer(body), fail: () => fail() };
}

async function render() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ScanCalibrationScreen />
    </SafeAreaProvider>,
  );
  await settleAfter(() => undefined);
  return tree;
}

function expectLoading(tree: Tree) {
  expect(tree.root.findAllByType(Skeleton)).toHaveLength(3);
  for (const text of [FOOD_A, copy.loadFailed, copy.emptyTitle]) expect(allText(tree)).not.toContain(text);
}

async function expectOnlyB(tree: Tree, readOfB: ReturnType<typeof hold>) {
  expectLoading(tree);
  await settleAfter(() => readOfB.answer(calibration(FOOD_B)));
  expect(allText(tree)).toContain(FOOD_B);
  expect(allText(tree)).not.toContain(FOOD_A);
}

const LEAVING: [string, () => Promise<void>][] = [
  ['a switch to B', () => setQueueAccount('user-b')],
  ['a sign-out', closeQueueSession],
];

beforeEach(async () => {
  mockCalibration.mockReset().mockResolvedValue(calibration(FOOD_A));
  await setQueueAccount('user-a');
});

afterEach(async () => {
  unmountAll();
  await setQueueAccount(null);
});

describe.each(LEAVING)('%s', (_label, leave) => {
  test("after A's answer: it was shown, and goes", async () => {
    const tree = await render();
    expect(allText(tree)).toContain(FOOD_A);
    const readOfB = hold();
    await settleAfter(leave);
    await expectOnlyB(tree, readOfB);
  });

  test("after A's read failed: the error goes", async () => {
    hold().fail();
    const tree = await render();
    expect(allText(tree)).toContain(copy.loadFailed);
    const readOfB = hold();
    await settleAfter(leave);
    await expectOnlyB(tree, readOfB);
  });

  test.each(['answer', 'fail'] as const)("while A's first load is pending (%s): it is dropped", async (end) => {
    const readOfA = hold();
    const tree = await render();
    const readOfB = hold();
    await settleAfter(leave);
    await settleAfter(() => readOfA[end](calibration(FOOD_A)));
    await expectOnlyB(tree, readOfB);
  });

  test.each(['answer', 'fail'] as const)("while A's Retry is pending (%s): it is dropped", async (end) => {
    hold().fail();
    const tree = await render();
    const retryOfA = hold();
    await settleAfter(() => {
      (buttonWithTitle(tree, en.errorState.retry)?.props.onPress as () => void)();
    });
    const readOfB = hold();
    await settleAfter(leave);
    await settleAfter(() => retryOfA[end](calibration(FOOD_A)));
    await expectOnlyB(tree, readOfB);
  });

  test.each([0, 1, 2, 3, 4, 6, 10])("%i microtasks after A's answer, in the same tick: only B is left", async (ticks) => {
    const readOfA = hold();
    const tree = await render();
    const readOfB = hold();
    await settleAfter(async () => {
      readOfA.answer(calibration(FOOD_A));
      for (let i = 0; i < ticks; i++) await Promise.resolve();
      await leave();
    });
    await expectOnlyB(tree, readOfB);
  });
});

test.each(['answer', 'fail'] as const)("A's %s while the queue still stores the switch to B changes nothing", async (end) => {
  const readOfA = hold();
  const tree = await render();
  let store: (isSaved: boolean) => void = () => undefined;
  jest.mocked(setItem).mockReturnValueOnce(new Promise((resolve) => (store = resolve)));
  let switching: Promise<void> | undefined;
  await settleAfter(() => {
    switching = setQueueAccount('user-b');
  });
  await settleAfter(() => readOfA[end](calibration(FOOD_A)));
  expectLoading(tree);

  const readOfB = hold();
  await settleAfter(() => {
    store(true);
    return switching;
  });
  await expectOnlyB(tree, readOfB);
});

test("A to B to A: A is read again, and neither A's first read nor B's counts", async () => {
  const firstOfA = hold();
  const tree = await render();
  const readOfB = hold();
  await settleAfter(() => setQueueAccount('user-b'));
  const secondOfA = hold();
  await settleAfter(() => setQueueAccount('user-a'));
  await settleAfter(() => firstOfA.answer(calibration('old A')));
  await settleAfter(() => readOfB.answer(calibration(FOOD_B)));
  expectLoading(tree);

  await settleAfter(() => secondOfA.answer(calibration(FOOD_A)));
  expect(mockCalibration).toHaveBeenCalledTimes(3);
  expect(allText(tree)).toContain(FOOD_A);
  for (const text of ['old A', FOOD_B]) expect(allText(tree)).not.toContain(text);
});

describe('in the same account', () => {
  test('a late answer is shown', async () => {
    const readOfA = hold();
    const tree = await render();
    expectLoading(tree);
    await settleAfter(() => setQueueAccount('user-a'));
    await settleAfter(() => readOfA.answer(calibration(FOOD_A)));
    expect(allText(tree)).toContain(FOOD_A);
    expect(mockCalibration).toHaveBeenCalledTimes(1);
  });

  test('Retry loads again: skeletons, then the answer', async () => {
    hold().fail();
    const tree = await render();
    const retry = hold();
    await settleAfter(() => {
      (buttonWithTitle(tree, en.errorState.retry)?.props.onPress as () => void)();
    });
    expectLoading(tree);
    await settleAfter(() => retry.answer(calibration(FOOD_A)));
    expect(allText(tree)).toContain(FOOD_A);
    expect(allText(tree)).not.toContain(copy.loadFailed);
  });
});
