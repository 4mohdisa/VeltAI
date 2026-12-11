// Row 31, round 717: closing the Food tab's anomaly banner, through the real useInsights
// (round 715 per-id guard) and AnomalyBanner (round 703 per-close guard). One close sends
// one dismiss and hides the banner; two presses in one frame still send one. Same setup as
// food.anomalyError.render.test.tsx, with only the anomaly read and dismissAnomaly of
// @/lib/api replaced. Spies, not a jest.mock factory: api.ts reaches itself again through
// src/debug while it loads, so a factory spreading requireActual sees no api yet.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import FoodLogScreen from '@/app/(tabs)/food';
import { hasAiConsent } from '@/lib/ai/consent';
import { api, type AIAnomaly } from '@/lib/api';
import { useFoodStore } from '@/lib/data/foodStore';
import en from '@/lib/i18n/locales/en.json';
import { act, findAll, renderScreen } from './helpers';

jest.mock('@/lib/design/reduceMotion', () => ({ useReduceMotion: jest.fn(() => true) }));

jest.mock('@/components/display/LoadingSkeleton', () => ({
  Skeleton: () => null,
  SkeletonList: () => null,
}));

jest.mock('@/lib/ai/consent', () => ({
  ...jest.requireActual('@/lib/ai/consent'),
  hasAiConsent: jest.fn(),
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const ANOMALY: AIAnomaly = {
  id: 'anomaly-1',
  title: 'Unusual spike in sodium',
  body: 'Sodium intake was well above your recent average yesterday.',
  dismissed: false,
  created_at: '2026-01-01T00:00:00.000Z',
};

let mockGetAnomalies: jest.SpyInstance;
let mockDismissAnomaly: jest.SpyInstance;

beforeEach(() => {
  (hasAiConsent as jest.Mock).mockResolvedValue(true);
  mockGetAnomalies = jest.spyOn(api.ai, 'getAnomalies').mockResolvedValue([ANOMALY]);
  mockDismissAnomaly = jest.spyOn(api.ai, 'dismissAnomaly').mockReturnValue(new Promise(() => undefined));
  useFoodStore.getState().reset();
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn(() =>
    Promise.resolve({ ok: true, status: 200, json: async () => ({ data: [], error: null }) }),
  );
});

// Only the two spies: restoreAllMocks would also wipe this file's jest.fn mocks.
afterEach(() => {
  mockGetAnomalies.mockRestore();
  mockDismissAnomaly.mockRestore();
});

const settle = async () => {
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
};

async function renderFoodLog() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <FoodLogScreen />
    </SafeAreaProvider>,
  );
  await settle();
  await settle();
  return tree;
}

type Tree = Awaited<ReturnType<typeof renderFoodLog>>;
// allText's JSON.stringify trips on a circular prop in the full Food screen tree,
// so match the rendered string children directly.
const hasText = (tree: Tree, text: string) => findAll(tree, (p) => p.children === text).length > 0;
const closeButton = (tree: Tree) =>
  findAll(tree, (p) => p.accessibilityLabel === en.insights.anomaly.dismiss && typeof p.onPress === 'function')[0];
// The close handler returns its guard's promise; braces keep act synchronous, so the
// presses land before act flushes.
const press = (tree: Tree) => closeButton(tree).props.onPress as () => void;

test('one close sends one dismiss for the anomaly and hides the banner', async () => {
  const tree = await renderFoodLog();
  expect(hasText(tree, ANOMALY.title!)).toBe(true);

  act(() => {
    press(tree)();
  });
  await settle();

  expect(mockDismissAnomaly).toHaveBeenCalledTimes(1);
  expect(mockDismissAnomaly).toHaveBeenCalledWith(ANOMALY.id);
  expect(hasText(tree, ANOMALY.title!)).toBe(false);
});

test('two presses of close in the same frame send one dismiss', async () => {
  const tree = await renderFoodLog();
  const close = press(tree);

  act(() => {
    close();
    close();
  });
  await settle();

  expect(mockDismissAnomaly).toHaveBeenCalledTimes(1);
  expect(mockDismissAnomaly).toHaveBeenCalledWith(ANOMALY.id);
});
