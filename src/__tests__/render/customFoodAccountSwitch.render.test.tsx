// Custom food form (src/app/food/custom-food.tsx): what one account typed belongs to that
// account. When another account signs in, or the user signs out, the form starts again
// empty, so nothing typed can be saved to the next account. Real screen and queue; the
// save is mocked.
import CustomFoodScreen from '@/app/food/custom-food';
import en from '@/lib/i18n/locales/en.json';
import { closeQueueSession, setQueueAccount } from '@/lib/offline/queue';
import { act, buttonWithTitle, findAll, renderScreen, unmountAll } from './helpers';

const mockSaveFood = jest.fn();
const mockLogMeal = jest.fn();
jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  saveFood: (...args: unknown[]) => mockSaveFood(...args),
  logMeal: (...args: unknown[]) => mockLogMeal(...args),
}));

jest.mock('@/lib/storage/secureStore', () => ({
  ...jest.requireActual('@/lib/storage/secureStore'),
  setItem: jest.fn().mockResolvedValue(true),
}));

type Tree = ReturnType<typeof renderScreen>;

const TYPED: [string, string][] = [
  [en.food.nameField, 'Rice Bowl'],
  [en.customFood.caloriesLabel, '500'],
  [en.labelScan.protein, '20'],
  [en.labelScan.carbs, '60'],
  [en.labelScan.fat, '7'],
  [en.labelScan.fibre, '4'],
];
const LEAVING: [string, () => Promise<void>][] = [
  ['another account signs in', () => setQueueAccount('user-b')],
  ['the user signs out', closeQueueSession],
];

const values = (tree: Tree) =>
  TYPED.map(([label]) => findAll(tree, (p) => p.label === label && typeof p.onChangeText === 'function')[0].props.value as string);

beforeEach(async () => {
  mockSaveFood.mockReset();
  mockLogMeal.mockReset();
  await setQueueAccount('user-a');
});

afterEach(unmountAll);

test.each(LEAVING)('when %s, the typed name and figures are gone and Save is off', async (_, leave) => {
  const tree = renderScreen(<CustomFoodScreen />);
  act(() => {
    for (const [label, text] of TYPED) (findAll(tree, (p) => p.label === label)[0].props.onChangeText as (v: string) => void)(text);
  });
  expect(values(tree)).toEqual(TYPED.map(([, text]) => text));
  expect(buttonWithTitle(tree, en.customFood.saveButton)!.props.disabled).toBe(false);

  await act(async () => {
    await leave();
    await new Promise((r) => setImmediate(r));
  });

  expect(values(tree)).toEqual(TYPED.map(() => ''));
  expect(buttonWithTitle(tree, en.customFood.saveButton)!.props.disabled).toBe(true);
  expect(mockSaveFood).not.toHaveBeenCalled();
  expect(mockLogMeal).not.toHaveBeenCalled();
});
