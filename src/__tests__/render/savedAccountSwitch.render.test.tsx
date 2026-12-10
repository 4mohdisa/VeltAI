// Row 31, round 623: My dishes (src/app/food/saved.tsx). A search typed by one account belongs to
// that account. When another account signs in, or the user signs out, with the sheet still open,
// the search box empties and the next account sees its whole saved list. The saved list is mocked.
import SavedFoodsScreen from '@/app/food/saved';
import { useSavedFoods } from '@/lib/data';
import en from '@/lib/i18n/locales/en.json';
import { closeQueueSession, setQueueAccount } from '@/lib/offline/queue';
import { act, findAll, renderScreen, unmountAll } from './helpers';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
  useFocusEffect: (cb: () => void) => jest.requireActual('react').useEffect(cb, [cb]),
}));

jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  useSavedFoods: jest.fn(),
}));

const FOODS = [
  { id: 's1', name: 'Protein bar', servingG: 60, calories: 220, protein: 20, carbs: 22, fat: 7 },
  { id: 's2', name: 'Oats with whey', servingG: 250, calories: 320, protein: 28, carbs: 40, fat: 8 },
];

const LEAVING: [string, () => Promise<void>][] = [
  ['another account signs in', () => setQueueAccount('user-b')],
  ['the user signs out', closeQueueSession],
];

type Tree = ReturnType<typeof renderScreen>;
const searchBox = (tree: Tree) => findAll(tree, (p) => p.accessibilityLabel === en.food.savedSearchLabel && typeof p.onChangeText === 'function')[0];
const addLabels = FOODS.map((f) => en.food.savedAddLabel.replace('{{name}}', f.name));
const rowCount = (tree: Tree) =>
  new Set(findAll(tree, (p) => addLabels.includes(p.accessibilityLabel as string)).map((n) => n.props.accessibilityLabel)).size;

beforeEach(async () => {
  jest.mocked(useSavedFoods).mockReturnValue({ data: FOODS, isLoading: false, error: null, refetch: jest.fn() });
  await setQueueAccount('user-a');
});

afterEach(unmountAll);

test.each(LEAVING)('when %s, the search typed goes and the whole saved list shows', async (_, leave) => {
  const tree = renderScreen(<SavedFoodsScreen />);
  act(() => (searchBox(tree).props.onChangeText as (s: string) => void)('protein bar'));
  expect(searchBox(tree).props.value).toBe('protein bar');
  expect(rowCount(tree)).toBe(1);

  await act(async () => {
    await leave();
    await new Promise((r) => setImmediate(r));
  });

  expect(searchBox(tree).props.value).toBe('');
  expect(rowCount(tree)).toBe(FOODS.length);
});
