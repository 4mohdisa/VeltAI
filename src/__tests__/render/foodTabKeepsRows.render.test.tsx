// Row 31: Food tab (src/app/(tabs)/food.tsx). Retry and pull to refresh read the day again over
// the meals already shown. The read in flight used to swap them for a skeleton, and a Retry after
// a failed read swapped them for the full-screen error.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import FoodLogScreen from '@/app/(tabs)/food';
import { hasAiConsent } from '@/lib/ai/consent';
import { ApiError } from '@/lib/api';
import { useFoodLog } from '@/lib/data';
import { useInsights } from '@/lib/data/aiBrain';
import { useFoodStore, type StoredMeal } from '@/lib/data/foodStore';
import { todayISO } from '@/lib/data/mappers';
import en from '@/lib/i18n/locales/en.json';
import { act, findAll, renderScreen } from './helpers';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
  useFocusEffect: (cb: () => void) => jest.requireActual('react').useEffect(cb, [cb]),
}));
jest.mock('@/lib/design/reduceMotion', () => ({ useReduceMotion: jest.fn(() => true) }));
jest.mock('@/components/display/LoadingSkeleton', () => ({
  Skeleton: () => null,
  SkeletonList: () => jest.requireActual('react').createElement('SkeletonList', { testID: 'skeleton' }),
}));
jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  useFoodLog: jest.fn(),
  useFoodSearch: () => ({ results: [], isLoading: false, error: null, refetch: jest.fn() }),
}));
jest.mock('@/lib/data/aiBrain', () => ({ useInsights: jest.fn() }));
jest.mock('@/lib/ai/consent', () => ({
  ...jest.requireActual('@/lib/ai/consent'),
  hasAiConsent: jest.fn(),
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const MEAL: StoredMeal = {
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
  jest.mocked(hasAiConsent).mockResolvedValue(false);
  jest.mocked(useInsights).mockReturnValue({
    insights: [],
    anomalies: [],
    loading: false,
    isError: false,
    dismiss: jest.fn(),
    refetch: jest.fn(),
  });
  useFoodStore.getState().reset();
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn(() =>
    Promise.resolve({ ok: true, status: 200, json: async () => ({ data: [], error: null }) }),
  );
});

async function renderFoodTab(state: { isLoading: boolean; error: Error | null; data: StoredMeal[] }) {
  jest.mocked(useFoodLog).mockReturnValue({ ...state, refetch: jest.fn() });
  act(() => useFoodStore.getState().setSelectedDate(todayISO()));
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
const withText = (tree: Tree, text: string) => findAll(tree, (p) => p.children === text);
const skeletons = (tree: Tree) => findAll(tree, (p) => p.testID === 'skeleton');

test('A: a read in flight over held meals keeps them on screen', async () => {
  const tree = await renderFoodTab({ isLoading: true, error: null, data: [MEAL] });
  // Was 0: the skeleton stood in for the meal until the read ended.
  expect(withText(tree, 'Tuna sandwich').length).toBeGreaterThan(0);
  expect(skeletons(tree)).toHaveLength(0);
});

test('A2: a read in flight over held meals keeps the calories card and the meal history link', async () => {
  const tree = await renderFoodTab({ isLoading: true, error: null, data: [MEAL] });
  // Was 0 for both: the card and the link left while the read ran.
  expect(withText(tree, en.gymLog.celebration.calories).length).toBeGreaterThan(0);
  expect(findAll(tree, (p) => p.accessibilityLabel === en.foodLog.mealHistory).length).toBeGreaterThan(0);
});

test('B: a Retry after a 400 keeps the held meals, with the notice, not the full-screen error', async () => {
  const tree = await renderFoodTab({ isLoading: true, error: new ApiError(400, 'Bad request'), data: [MEAL] });
  expect(withText(tree, 'Tuna sandwich').length).toBeGreaterThan(0);
  expect(withText(tree, en.food.loadFailed).length).toBeGreaterThan(0);
  expect(withText(tree, en.food.empty.loadFailed)).toHaveLength(0);
});

test('C: a first read with nothing held shows the skeleton, not the empty message', async () => {
  const tree = await renderFoodTab({ isLoading: true, error: null, data: [] });
  expect(skeletons(tree).length).toBeGreaterThan(0);
  expect(withText(tree, en.foodLog.noMealsTitle)).toHaveLength(0);
});
