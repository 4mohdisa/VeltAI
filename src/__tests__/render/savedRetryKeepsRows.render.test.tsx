// Row 31: My dishes (src/app/food/saved.tsx). Retry on the "couldn't load" notice reads the saved
// dishes again over the ones already shown. The read in flight used to swap them for a skeleton.
import SavedFoodsScreen from '@/app/food/saved';
import { useSavedFoods } from '@/lib/data';
import { findAll, renderScreen } from './helpers';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
  useFocusEffect: (cb: () => void) => jest.requireActual('react').useEffect(cb, [cb]),
}));

jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  useSavedFoods: jest.fn(),
}));

const DISH = { id: 's1', name: 'Oats with whey', servingG: 250, calories: 320, protein: 28, carbs: 40, fat: 8 };

test('a read again after a failed one keeps the dishes shown', () => {
  jest.mocked(useSavedFoods).mockReturnValue({ data: [DISH], isLoading: true, error: new Error('400'), refetch: jest.fn() });
  const tree = renderScreen(<SavedFoodsScreen />);
  // Was 0: the skeleton stood in for the dish until the read ended.
  expect(findAll(tree, (p) => p.children === DISH.name).length).toBeGreaterThan(0);
});

test('a first read with nothing held still shows the loading state, not the empty copy', () => {
  jest.mocked(useSavedFoods).mockReturnValue({ data: [], isLoading: true, error: null, refetch: jest.fn() });
  const tree = renderScreen(<SavedFoodsScreen />);
  expect(findAll(tree, (p) => p.children === 'No saved foods yet')).toHaveLength(0);
});
