// Quick add (src/app/food/quick-add.tsx): what one account set belongs to that account. When
// another account signs in, or the user signs out, the sheet starts again at 250 kcal on its
// first meal, so nothing set can be logged to the next account. Real screen and queue; the
// write is mocked.
import QuickAddScreen from '@/app/food/quick-add';
import en from '@/lib/i18n/locales/en.json';
import { closeQueueSession, setQueueAccount } from '@/lib/offline/queue';
import { act, buttonWithTitle, findAll, renderScreen, unmountAll } from './helpers';

const mockSaveFoodLog = jest.fn();
jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  saveFoodLog: (...args: unknown[]) => mockSaveFoodLog(...args),
}));

type Tree = ReturnType<typeof renderScreen>;

const LEAVING: [string, () => Promise<void>][] = [
  ['another account signs in', () => setQueueAccount('user-b')],
  ['the user signs out', closeQueueSession],
];

const addLabel = (kcal: string) => en.food.quickAddAction.replace('{{calories}}', kcal);
const mealPicker = (tree: Tree) => findAll(tree, (p) => Array.isArray(p.options) && typeof p.onChange === 'function')[0];

beforeEach(async () => {
  mockSaveFoodLog.mockReset();
  await setQueueAccount('user-a');
});

afterEach(unmountAll);

test.each(LEAVING)('when %s, the figure and meal go back to the start and nothing is logged', async (_, leave) => {
  const tree = renderScreen(<QuickAddScreen />);
  const firstMeal = String(mealPicker(tree).props.value);
  const otherMeal = (mealPicker(tree).props.options as { value: string }[]).map((o) => o.value).find((v) => v !== firstMeal)!;
  act(() => {
    (findAll(tree, (p) => p.accessibilityLabel === en.food.quickAddIncrease.replace('{{step}}', '50'))[0].props.onPress as () => void)();
  });
  act(() => (mealPicker(tree).props.onChange as (v: string) => void)(otherMeal));
  expect(!!buttonWithTitle(tree, addLabel('300 kcal'))).toBe(true);
  expect(String(mealPicker(tree).props.value)).toBe(otherMeal);

  await act(async () => {
    await leave();
    await new Promise((r) => setImmediate(r));
  });

  expect(!!buttonWithTitle(tree, addLabel('300 kcal'))).toBe(false);
  expect(!!buttonWithTitle(tree, addLabel('250 kcal'))).toBe(true);
  expect(String(mealPicker(tree).props.value)).toBe(firstMeal);
  expect(mockSaveFoodLog).not.toHaveBeenCalled();
});
