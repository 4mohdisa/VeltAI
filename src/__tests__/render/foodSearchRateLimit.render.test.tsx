// PHASE4_ROWS.md row 21: a food search over the rate limit (429) says so on both
// search screens, and Retry searches again; any other failure keeps the generic
// message. Real screens and useFoodSearch; only the search call is mocked.
import type { ReactElement } from 'react';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import FoodLogScreen from '@/app/(tabs)/food';
import NewRecipeScreen from '@/app/food/new-recipe';
import { api, ApiError } from '@/lib/api';
import { useFoodStore } from '@/lib/data/foodStore';
import en from '@/lib/i18n/locales/en.json';
import { act, buttonWithTitle, findAll, renderScreen } from './helpers';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), setParams: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
  useFocusEffect: (cb: () => void) => jest.requireActual('react').useEffect(cb, [cb]),
}));
jest.mock('@/lib/env', () => ({ ...jest.requireActual('@/lib/env'), isDevBuild: () => false }));
jest.mock('@/lib/design/reduceMotion', () => ({ useReduceMotion: jest.fn(() => true) }));
jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null, SkeletonList: () => null }));
jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  useFoodLog: () => ({ data: [], isLoading: false, error: null, refetch: jest.fn() }),
}));
jest.mock('@/lib/data/aiBrain', () => ({
  useInsights: () => ({ insights: [], anomalies: [], loading: false, isError: false, dismiss: jest.fn() }),
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const { searchFailed, searchRateLimited } = en.food.empty;

const search = jest.spyOn(api.foodSearch, 'search');
type Tree = ReturnType<typeof renderScreen>;

const shows = (tree: Tree, text: string) => findAll(tree, (p) => p.children === text).length > 0;

/** Past the search debounce, with the answer applied. */
const settle = () => act(() => new Promise<void>((r) => setTimeout(r, 300)));

const press = (tree: Tree, title: string) => act(() => (buttonWithTitle(tree, title)!.props.onPress as () => void)());

async function searchOats(screen: ReactElement, openSheet?: string) {
  const tree = renderScreen(<SafeAreaProvider initialMetrics={METRICS}>{screen}</SafeAreaProvider>);
  if (openSheet) press(tree, openSheet);
  act(() => {
    const field = findAll(tree, (p) => p.placeholder === en.foodLog.searchPlaceholder && typeof p.onChangeText === 'function')[0];
    (field.props.onChangeText as (v: string) => void)('oats');
  });
  await settle();
  return tree;
}

beforeEach(() => {
  search.mockReset();
  useFoodStore.getState().reset();
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn(() =>
    Promise.resolve({ ok: true, status: 200, json: async () => ({ data: [], error: null }) }),
  );
});

describe.each([
  ['the Food tab', () => searchOats(<FoodLogScreen />)],
  ['the New Recipe sheet', () => searchOats(<NewRecipeScreen />, en.newRecipe.addIngredient)],
])('%s', (_name, open) => {
  test('a 429 shows the rate limit message, and Retry searches again', async () => {
    search.mockRejectedValueOnce(new ApiError(429, 'too many requests'));
    search.mockResolvedValueOnce([]);
    const tree = await open();
    expect(shows(tree, searchRateLimited)).toBe(true);
    expect(shows(tree, searchFailed)).toBe(false);

    press(tree, en.errorState.retry);
    await settle();
    expect(search.mock.calls).toEqual([['oats'], ['oats']]);
    expect(shows(tree, searchRateLimited)).toBe(false);
  });

  test.each([
    ['a 500', new ApiError(500, 'failed')],
    ['a lost connection', new TypeError('Network request failed')],
  ])('%s keeps the generic message', async (_failure, error) => {
    search.mockRejectedValueOnce(error);
    const tree = await open();
    expect(shows(tree, searchFailed)).toBe(true);
    expect(shows(tree, searchRateLimited)).toBe(false);
  });
});
