// PHASE4_ROWS.md row 31: Scan accuracy (src/app/profile/scan-calibration.tsx) closed, or its account
// switched, while its read is open. A reply that lands after shows, opens and navigates nothing.
// Real screen and queue; the read, the paywall and the secure store are mocked.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import ScanCalibrationScreen from '@/app/profile/scan-calibration';
import { useToastStore } from '@/components/display/toastStore';
import { ApiError } from '@/lib/api';
import { presentPaywall } from '@/lib/billing/purchases';
import en from '@/lib/i18n/locales/en.json';
import { setQueueAccount } from '@/lib/offline/queue';
import type { ScanCalibration } from '@/lib/types';
import { act, allText, renderScreen, unmountAll } from './helpers';

const mockCalibration = jest.fn();
jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  api: { scan: { calibration: () => mockCalibration() } },
}));

jest.mock('@/lib/billing/purchases', () => ({
  isBillingEnabled: () => true,
  presentPaywall: jest.fn().mockResolvedValue('cancelled'),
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
const FOOD_A = 'Rice of A';
const CALIBRATION_A: ScanCalibration = {
  factors: [{ food_name: FOOD_A, multiplier: 1.2, sample_count: 4 }],
  accuracy_summary: {
    total_scans: 10,
    corrected_count: 3,
    avg_correction_magnitude: 0.1,
    most_underestimated: [FOOD_A],
    most_overestimated: [],
  },
};

const settleAfter = (step: () => unknown) =>
  act(async () => {
    await step();
    await new Promise((r) => setImmediate(r));
  });

/** The next read stays on the wire until it is answered or fails. */
function hold() {
  const reply = { answer: (_: unknown) => undefined as void, fail: (_: Error) => undefined as void };
  mockCalibration.mockReturnValueOnce(
    new Promise((resolve, reject) => {
      reply.answer = resolve;
      reply.fail = reject;
    }),
  );
  return reply;
}

const render = () =>
  renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ScanCalibrationScreen />
    </SafeAreaProvider>,
  );

function expectNothingOpened() {
  expect(router.push).not.toHaveBeenCalled();
  expect(router.replace).not.toHaveBeenCalled();
  expect(router.back).not.toHaveBeenCalled();
  expect(useToastStore.getState().current).toBeNull();
  expect(presentPaywall).not.toHaveBeenCalled();
}

beforeEach(async () => {
  mockCalibration.mockReset();
  jest.mocked(router.push).mockClear();
  jest.mocked(router.replace).mockClear();
  jest.mocked(router.back).mockClear();
  jest.mocked(presentPaywall).mockClear();
  useToastStore.setState({ current: null });
  await setQueueAccount('user-a');
});

afterEach(async () => {
  unmountAll();
  await setQueueAccount(null);
});

test.each([
  ['an answer', (reply: ReturnType<typeof hold>) => reply.answer(CALIBRATION_A)],
  [
    'a daily limit refusal (429)',
    (reply: ReturnType<typeof hold>) => reply.fail(new ApiError(429, 'No more.', { code: 'ai_daily_limit_reached' })),
  ],
  ['a consent refusal (403)', (reply: ReturnType<typeof hold>) => reply.fail(new ApiError(403, 'ai_consent_required'))],
])('%s that lands after the screen closed shows, opens and navigates nothing', async (_label, end) => {
  const reply = hold();
  render();
  await settleAfter(() => undefined);
  expect(mockCalibration).toHaveBeenCalledTimes(1);

  unmountAll();
  await settleAfter(() => end(reply));

  expect(mockCalibration).toHaveBeenCalledTimes(1);
  expectNothingOpened();
});

test("an answer that lands after an account switch is not shown to the next account", async () => {
  const replyA = hold();
  hold();
  const tree = render();
  await settleAfter(() => undefined);

  await settleAfter(() => setQueueAccount('user-b'));
  await settleAfter(() => replyA.answer(CALIBRATION_A));

  expect(mockCalibration).toHaveBeenCalledTimes(2);
  expect(allText(tree)).not.toContain(FOOD_A);
  expect(allText(tree)).not.toContain(en.settings.scanCalibration.emptyTitle);
  expectNothingOpened();
});
