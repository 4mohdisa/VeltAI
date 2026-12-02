// PHASE4_ROWS.md row 31, round 898: the servings sheet in RecipesList
// (src/components/food/RecipesList.tsx) is not closed by a scrim tap while its
// log is in flight. When idle, or once the log has ended, the scrim closes it.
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

type Tree = ReturnType<typeof renderScreen>;

const settleAfter = (step: () => unknown) =>
  act(async () => {
    await step();
    await new Promise((r) => setImmediate(r));
  });

const logButtons = (tree: Tree) => findAll(tree, (p) => p.title === en.recipesList.log);
const isOpen = (tree: Tree) => tree.root.findByType(BottomSheet).props.visible as boolean;
const tapScrim = (tree: Tree) =>
  settleAfter(() =>
    (findAll(tree, (p) => p.accessibilityLabel === en.common.close && typeof p.onTouchEnd === 'function')[0].props.onTouchEnd as () => void)(),
  );

async function openSheet() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <RecipesList onNew={jest.fn()} />
    </SafeAreaProvider>,
  );
  await settleAfter(() => undefined);
  await settleAfter(() => (logButtons(tree)[0].props.onPress as () => void)());
  expect(isOpen(tree)).toBe(true);
  return tree;
}

/** Confirms the log in the sheet, with the request held until `end` is called. */
async function startLog(tree: Tree) {
  let end: (isAnswered: boolean) => void = () => undefined;
  mockLog.mockReturnValueOnce(
    new Promise((resolve, reject) => (end = (isAnswered) => (isAnswered ? resolve({ created: 1 }) : reject(new Error('offline'))))),
  );
  const buttons = logButtons(tree);
  await settleAfter(() => (buttons[buttons.length - 1].props.onPress as () => void)());
  expect(mockLog).toHaveBeenCalledTimes(1);
  return (isAnswered: boolean) => settleAfter(() => end(isAnswered));
}

beforeEach(() => {
  mockList.mockReset().mockResolvedValue([RECIPE]);
  mockLog.mockReset();
});

afterEach(unmountAll);

test('while idle, a scrim tap closes the sheet', async () => {
  const tree = await openSheet();
  await tapScrim(tree);
  expect(isOpen(tree)).toBe(false);
});

test('during a log a scrim tap is ignored, and the sheet closes when the log lands', async () => {
  const tree = await openSheet();
  const end = await startLog(tree);

  await tapScrim(tree);
  expect(isOpen(tree)).toBe(true);

  await end(true);
  expect(isOpen(tree)).toBe(false);
});

test('after a failed log the sheet stays open until the scrim is tapped', async () => {
  const tree = await openSheet();
  const end = await startLog(tree);
  await end(false);
  expect(isOpen(tree)).toBe(true);
  await tapScrim(tree);
  expect(isOpen(tree)).toBe(false);
});
