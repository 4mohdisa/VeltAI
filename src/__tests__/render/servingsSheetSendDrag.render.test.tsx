// PHASE4_ROWS.md row 31, round 906: the servings sheet in RecipesList
// (src/components/food/RecipesList.tsx, on the shared BottomSheet) dragged past
// its close point while a log is in flight stays open, and springs back to the
// open position rather than staying half dragged. Once the log lands it closes once.
// Jest's reanimated mock keeps no position across renders, so the drag is a fling
// past the close speed, and the spring back is read from the animation it starts.
import { GestureDetector, State } from 'react-native-gesture-handler';
import { fireGestureHandler } from 'react-native-gesture-handler/jest-utils';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import { RecipesList } from '@/components/food/RecipesList';
import { BottomSheet } from '@/components/navigation/BottomSheet';
import type { Recipe } from '@/lib/api';
import en from '@/lib/i18n/locales/en.json';
import { act, findAll, renderScreen, unmountAll } from './helpers';

const mockList = jest.fn();
const mockLog = jest.fn();
jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  api: {
    ...jest.requireActual('@/lib/api').api,
    recipes: {
      list: (...args: unknown[]) => mockList(...args),
      log: (...args: unknown[]) => mockLog(...args),
    },
  },
}));

// Every animation the sheet starts, by its target.
const mockAnimateTo = jest.fn();
jest.mock('react-native-reanimated', () => {
  const actual = jest.requireActual('react-native-reanimated/mock');
  return {
    ...actual,
    withTiming: (to: number, ...rest: unknown[]) => {
      mockAnimateTo(to);
      return actual.withTiming(to, ...rest);
    },
  };
});

jest.mock('@/components/display/LoadingSkeleton', () => ({
  Skeleton: () => null,
  SkeletonCard: () => null,
  SkeletonList: () => null,
}));

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
  useFocusEffect: (cb: () => void) => jest.requireActual('react').useEffect(cb, [cb]),
  usePathname: () => '/food/meals',
  Href: {},
}));

const RECIPE: Recipe = {
  id: 'r1',
  user_id: 'u1',
  name: 'My Curry',
  description: null,
  total_calories: 600,
  total_protein: 40,
  total_carbs: 30,
  total_fat: 20,
  total_fibre: 8,
  serving_count: 2,
  ingredients: [],
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-01T00:00:00.000Z',
};

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
/** Faster than the sheet's 800pt/s close speed. */
const FLING = 2000;
/** The sheet's open position. */
const OPEN = 0;

type Tree = ReturnType<typeof renderScreen>;

const settleAfter = (step: () => unknown) =>
  act(async () => {
    await step();
    await new Promise((r) => setImmediate(r));
  });

const logButtons = (tree: Tree) => findAll(tree, (p) => p.title === en.recipesList.log);
const isOpen = (tree: Tree) => tree.root.findByType(BottomSheet).props.visible as boolean;

const dragDown = (tree: Tree) =>
  settleAfter(() =>
    fireGestureHandler(tree.root.findByType(GestureDetector).props.gesture, [
      { state: State.BEGAN, translationY: 0 },
      { state: State.ACTIVE, translationY: 0 },
      { state: State.END, translationY: 0, velocityY: FLING },
    ]),
  );

beforeEach(() => {
  mockList.mockReset().mockResolvedValue([RECIPE]);
  mockLog.mockReset();
});

afterEach(unmountAll);

test('a drag past the close point during a log springs back, and the sheet closes once when the log lands', async () => {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <RecipesList onNew={jest.fn()} />
    </SafeAreaProvider>,
  );
  await settleAfter(() => undefined);
  await settleAfter(() => (logButtons(tree)[0].props.onPress as () => void)());

  let land: () => void = () => undefined;
  mockLog.mockReturnValueOnce(new Promise((resolve) => (land = () => resolve({ created: 1 }))));
  const buttons = logButtons(tree);
  await settleAfter(() => (buttons[buttons.length - 1].props.onPress as () => void)());

  mockAnimateTo.mockClear();
  await dragDown(tree);
  expect(isOpen(tree)).toBe(true);
  expect(mockAnimateTo.mock.calls).toEqual([[OPEN]]);

  await settleAfter(land);
  expect(isOpen(tree)).toBe(false);
  expect(mockLog).toHaveBeenCalledTimes(1);
});

test('while idle, a drag past the close point closes the sheet', async () => {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <RecipesList onNew={jest.fn()} />
    </SafeAreaProvider>,
  );
  await settleAfter(() => undefined);
  await settleAfter(() => (logButtons(tree)[0].props.onPress as () => void)());

  await dragDown(tree);
  expect(isOpen(tree)).toBe(false);
  expect(mockLog).not.toHaveBeenCalled();
});
