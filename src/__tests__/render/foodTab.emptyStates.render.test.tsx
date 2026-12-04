// PHASE3_ROWS.md row 13, Food tab states with no meals. Mounts the real Food tab
// (the food.anomalyError.render.test.tsx pattern) with useFoodLog and useInsights
// mocked, and checks each no-data state shows its own copy: today, a past day
// (which used to say "add your first meal"), a failed read, and loading. The
// offline queue depth is mocked to check the PendingSyncBanner shows and hides.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';
import { router } from 'expo-router';

import FoodLogScreen from '@/app/(tabs)/food';
import { hasAiConsent } from '@/lib/ai/consent';
import type { AIAnomaly } from '@/lib/api';
import { useFoodLog } from '@/lib/data';
import { useInsights } from '@/lib/data/aiBrain';
import { useFoodStore, type StoredMeal } from '@/lib/data/foodStore';
import { todayISO } from '@/lib/data/mappers';
import en from '@/lib/i18n/locales/en.json';
import { act, buttonWithTitle, findAll, renderScreen } from './helpers';

jest.mock('@/lib/design/reduceMotion', () => ({ useReduceMotion: jest.fn(() => true) }));

jest.mock('@/components/display/LoadingSkeleton', () => ({
  Skeleton: () => null,
  SkeletonList: () => null,
}));

jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  useFoodLog: jest.fn(),
  useFoodSearch: () => ({ results: [], isLoading: false, error: null, refetch: jest.fn() }),
}));

let mockDepth = 0;
jest.mock('@/lib/offline/queue', () => ({
  ...jest.requireActual('@/lib/offline/queue'),
  subscribe: (listener: (count: number) => void) => {
    listener(mockDepth);
    return () => undefined;
  },
}));

jest.mock('@/lib/data/aiBrain', () => ({ useInsights: jest.fn() }));

jest.mock('@/lib/ai/consent', () => ({
  ...jest.requireActual('@/lib/ai/consent'),
  hasAiConsent: jest.fn(),
}));

const insights = (anomalies: AIAnomaly[]) => ({
  insights: [],
  anomalies,
  loading: false,
  isError: false,
  dismiss: jest.fn(),
  refetch: jest.fn(),
});

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

type FoodLogState = { isLoading?: boolean; error?: Error | null; data?: StoredMeal[] };

const foodLog = ({ isLoading = false, error = null, data = [] }: FoodLogState) => ({
  data,
  isLoading,
  error,
  refetch: jest.fn(),
});

const PAST_DAY = '2020-01-01';

const PAST_DAY_MEAL: StoredMeal = {
  id: 'meal-1',
  slot: 'Lunch',
  time: '12:30',
  method: 'manual',
  calories: 420,
  protein: 30,
  carbs: 40,
  fat: 12,
  items: [{ id: 'item-1', name: 'Tuna sandwich', quantityG: 200, calories: 420, protein: 30, carbs: 40, fat: 12 }],
};

beforeEach(() => {
  mockDepth = 0;
  jest.mocked(hasAiConsent).mockResolvedValue(false);
  jest.mocked(useInsights).mockReturnValue(insights([]));
  useFoodStore.getState().reset();
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn(() =>
    Promise.resolve({ ok: true, status: 200, json: async () => ({ data: [], error: null }) }),
  );
});

async function renderFoodTab(state: FoodLogState, date = todayISO()) {
  (useFoodLog as jest.Mock).mockReturnValue(foodLog(state));
  act(() => useFoodStore.getState().setSelectedDate(date));
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <FoodLogScreen />
    </SafeAreaProvider>,
  );
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
  return tree;
}

type Tree = Awaited<ReturnType<typeof renderFoodTab>>;
// allText's JSON.stringify trips on a circular prop in the full Food screen tree,
// so match the rendered string children directly.
const hasText = (tree: Tree, text: string) => findAll(tree, (p) => p.children === text).length > 0;

test('today with no meals shows "No meals yet" and the first-meal hint', async () => {
  const tree = await renderFoodTab({});
  expect(hasText(tree, 'No meals yet')).toBe(true);
  expect(hasText(tree, 'Tap + to add your first meal.')).toBe(true);
});

test('a past day with no meals says nothing was logged, not "add your first meal"', async () => {
  const tree = await renderFoodTab({}, PAST_DAY);
  expect(hasText(tree, 'No meals yet')).toBe(true);
  expect(hasText(tree, 'Nothing was logged on this day.')).toBe(true);
  expect(hasText(tree, 'Tap + to add your first meal.')).toBe(false);
});

test('a failed read shows the load error, not the empty state', async () => {
  const tree = await renderFoodTab({ error: new Error('Network request failed') });
  expect(hasText(tree, "We couldn't load today's food log. Check your connection and try again.")).toBe(true);
  expect(hasText(tree, 'No meals yet')).toBe(false);
});

test('a failed read on a past day says "this day", not "today"', async () => {
  const tree = await renderFoodTab({ error: new Error('Network request failed') }, PAST_DAY);
  expect(hasText(tree, "We couldn't load this day's food log. Check your connection and try again.")).toBe(true);
  expect(hasText(tree, "We couldn't load today's food log. Check your connection and try again.")).toBe(false);
  expect(hasText(tree, 'No meals yet')).toBe(false);
});

test('a failed read on a past day with rows on the device shows the past-day notice, not the first-meal prompt', async () => {
  const tree = await renderFoodTab({ error: new Error('Network request failed'), data: [PAST_DAY_MEAL] }, PAST_DAY);
  expect(hasText(tree, "Couldn't load this day's food log.")).toBe(true);
  expect(hasText(tree, 'Tap + to add your first meal.')).toBe(false);
});

test('loading shows the skeleton, not the empty state', async () => {
  const tree = await renderFoodTab({ isLoading: true });
  expect(findAll(tree, (p) => p.rows === 5).length).toBeGreaterThan(0);
  expect(hasText(tree, 'No meals yet')).toBe(false);
});

test('queued offline changes show the PendingSyncBanner', async () => {
  mockDepth = 2;
  const tree = await renderFoodTab({});
  expect(hasText(tree, en.pendingSync.waiting_other.replace('{{count}}', '2'))).toBe(true);
});

test('no queued changes hide the PendingSyncBanner', async () => {
  const tree = await renderFoodTab({});
  expect(findAll(tree, (p) => p.accessibilityRole === 'alert')).toHaveLength(0);
});

test('a double tap on Add meal opens the Add sheet once', async () => {
  const tree = await renderFoodTab({});
  jest.mocked(router.push).mockClear();
  const addMeal = buttonWithTitle(tree, en.foodLog.addMeal)!.props.onPress as () => void;
  act(() => {
    addMeal();
    addMeal();
  });
  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith('/food/add');
});

test('a double tap on the calendar controls opens the calendar once', async () => {
  const tree = await renderFoodTab({});
  jest.mocked(router.push).mockClear();
  const pickDay = en.food.pickDayLabel.replace('{{date}}', '');
  const pickers = findAll(
    tree,
    (p) => typeof p.onPress === 'function' && String(p.accessibilityLabel ?? '').endsWith(pickDay),
  );
  expect(pickers.length).toBeGreaterThanOrEqual(2);
  act(() => pickers.forEach((n) => (n.props.onPress as () => void)()));
  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith('/food/calendar');
});

test('a double tap on a logged food opens the detail sheet once', async () => {
  const tree = await renderFoodTab({ data: [PAST_DAY_MEAL] });
  jest.mocked(router.push).mockClear();
  const row = findAll(tree, (p) => p.item != null && typeof p.onPress === 'function')[0];
  const open = row.props.onPress as () => void;
  act(() => {
    open();
    open();
  });
  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith('/food/detail');
});

test('a double tap on Add custom food after a search with no matches opens it once', async () => {
  const tree = await renderFoodTab({});
  const search = findAll(
    tree,
    (p) => p.placeholder === en.foodLog.searchPlaceholder && typeof p.onChangeText === 'function',
  )[0];
  act(() => (search.props.onChangeText as (text: string) => void)('zzz'));
  jest.mocked(router.push).mockClear();
  const addCustom = buttonWithTitle(tree, en.foodLog.addCustomFood)!.props.onPress as () => void;
  act(() => {
    addCustom();
    addCustom();
  });
  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith({ pathname: '/food/custom-food', params: { slot: expect.any(String) } });
});

test('a double tap on Meal history opens it once', async () => {
  const tree = await renderFoodTab({ data: [PAST_DAY_MEAL] });
  jest.mocked(router.push).mockClear();
  const history = findAll(
    tree,
    (p) => p.accessibilityLabel === en.foodLog.mealHistory && typeof p.onPress === 'function',
  )[0];
  const open = history.props.onPress as () => void;
  act(() => {
    open();
    open();
  });
  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith('/food/history');
});

test('a double tap on the anomaly banner opens Insights once', async () => {
  jest.mocked(hasAiConsent).mockResolvedValue(true);
  jest.mocked(useInsights).mockReturnValue(
    insights([
      {
        id: 'anomaly-1',
        title: 'Unusual spike in sodium',
        body: 'Sodium intake was well above your recent average yesterday.',
        dismissed: false,
        created_at: '2026-01-01T00:00:00.000Z',
      },
    ]),
  );
  const tree = await renderFoodTab({});
  jest.mocked(router.push).mockClear();
  const banner = findAll(tree, (p) => Array.isArray(p.anomalies) && typeof p.onPress === 'function')[0];
  const open = banner.props.onPress as () => void;
  act(() => {
    open();
    open();
  });
  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith('/insights');
});
