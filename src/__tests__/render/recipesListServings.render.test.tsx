// PHASE4_ROWS.md row 31: the servings in the recipe log sheet and its toast use the
// app language's decimal mark, so French shows 1,5 where English shows 1.5.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import { RecipesList } from '@/components/food/RecipesList';
import { useToastStore } from '@/components/display/toastStore';
import { api, type Recipe } from '@/lib/api';
import i18n from '@/lib/i18n';
import { act, findAll, renderScreen, unmountAll } from './helpers';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useFocusEffect: (cb: () => void) => {
    const { useEffect } = jest.requireActual<typeof import('react')>('react');
    useEffect(cb, [cb]);
  },
}));

jest.mock('@/lib/design/reduceMotion', () => ({ useReduceMotion: jest.fn(() => true) }));

jest.mock('@/lib/api', () => {
  const actual = jest.requireActual('@/lib/api');
  return {
    ...actual,
    api: { ...actual.api, recipes: { list: jest.fn(), log: jest.fn() }, foodLogs: { list: jest.fn() } },
  };
});

const CHILI: Recipe = {
  id: 'recipe-1',
  user_id: 'user-1',
  name: 'Chili',
  description: null,
  total_calories: 1600,
  total_protein: 120,
  total_carbs: 140,
  total_fat: 60,
  total_fibre: 40,
  serving_count: 4,
  ingredients: [],
  created_at: '2026-11-01T12:00:00Z',
  updated_at: '2026-11-01T12:00:00Z',
};

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

beforeEach(() => {
  (api.recipes.list as jest.Mock).mockReset().mockResolvedValue([CHILI]);
  (api.recipes.log as jest.Mock).mockReset().mockResolvedValue({ entries_created: 1 });
  (api.foodLogs.list as jest.Mock).mockReset().mockResolvedValue([]);
  useToastStore.getState().dismiss();
});

afterEach(async () => {
  unmountAll();
  await act(async () => {
    await i18n.changeLanguage('en');
  });
});

const settle = (step: () => unknown) =>
  act(async () => {
    await step();
    await new Promise((r) => setImmediate(r));
  });

test.each([
  ['en', '1.5'],
  ['fr', '1,5'],
])('in %s 1.5 servings show as %s in the sheet and the toast', async (lng, shown) => {
  await settle(() => i18n.changeLanguage(lng));
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <RecipesList onNew={jest.fn()} />
    </SafeAreaProvider>,
  );
  await settle(() => undefined);

  const press = (match: (p: Record<string, unknown>) => boolean) =>
    settle(findAll(tree, (p) => match(p) && typeof p.onPress === 'function')[0].props.onPress as () => void);
  const logLabel = i18n.t('recipesList.log');

  await press((p) => p.accessibilityLabel === i18n.t('recipesList.logName', { name: 'Chili' }));
  await press((p) => p.accessibilityLabel === i18n.t('common.increase'));
  expect(findAll(tree, (p) => p.children === shown).length).toBeGreaterThan(0);

  await press((p) => p.title === logLabel && p.accessibilityLabel === undefined);
  expect(useToastStore.getState().current?.message).toContain(`${shown} ×`);
});
