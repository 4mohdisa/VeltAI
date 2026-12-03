// My dishes (src/app/food/saved.tsx): the meal slots come from the shared SLOTS in
// @/lib/data/mappers, and a dish row shows grams and protein with one decimal and
// the app language's separators. Calories stay whole.
import SavedFoodsScreen from '@/app/food/saved';
import { logMeal, useSavedFoods } from '@/lib/data';
import type { SavedFood } from '@/lib/mock/data';
import { act, allText, findAll, renderScreen } from './render/helpers';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({ slot: 'Lunch' }),
  useFocusEffect: (cb: () => void) => jest.requireActual('react').useEffect(cb, [cb]),
}));

// A shared list without Lunch: the screen must ignore ?slot=Lunch, which only
// holds if it reads this list and not a copy of its own.
jest.mock('@/lib/data/mappers', () => ({
  ...jest.requireActual('@/lib/data/mappers'),
  SLOTS: ['Breakfast'],
}));

jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  useSavedFoods: jest.fn(),
  logMeal: jest.fn(),
  slotForNow: () => 'Dinner',
}));

jest.mock('@/components/display/toastStore', () => ({ showToast: jest.fn() }));

const dish: SavedFood = { id: 's1', name: 'Big batch', servingG: 1234.5, calories: 1500, protein: 1234.5, carbs: 10, fat: 5 };

function renderSaved() {
  (useSavedFoods as jest.Mock).mockReturnValue({ data: [dish], isLoading: false, error: null, refetch: jest.fn() });
  return renderScreen(<SavedFoodsScreen />);
}

test('the slot list is the shared export from @/lib/data/mappers', () => {
  const tree = renderSaved();
  const add = findAll(tree, (p) => p.accessibilityLabel === `Add ${dish.name}` && typeof p.onPress === 'function')[0];
  act(() => (add.props.onPress as () => void)());
  expect((logMeal as jest.Mock).mock.calls[0][0]).toBe('Dinner');
});

test('a dish row shows grams and protein with one decimal, calories whole', () => {
  expect(allText(renderSaved())).toContain('1,234.5 g · 1,500 kcal · P 1,234.5g');
});
