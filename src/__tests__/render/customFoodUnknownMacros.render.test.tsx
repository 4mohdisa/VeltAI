// PHASE4_ROWS.md row 42: the custom food form (src/app/food/custom-food.tsx) saved a blank protein,
// carbs or fat as 0 g, a figure nobody entered, and with a meal chosen it logged that too. Now a
// blank macro shows a dash, Save stays off with a line saying why, and nothing is saved or logged
// until each is typed. A typed 0 is a real figure and saves. A blank energy keeps its kcal
// placeholder and Save off, and now has its own line saying why (round 462).
// saveFood and logMeal are mocked, as in customFoodSave.render.test.tsx. All figures are made up.
import CustomFoodScreen from '@/app/food/custom-food';
import { logMeal, saveFood } from '@/lib/data';
import en from '@/lib/i18n/locales/en.json';
import { act, buttonWithTitle, findAll, renderScreen } from './helpers';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({ slot: 'Lunch' }),
  useFocusEffect: (cb: () => void) => jest.requireActual('react').useEffect(cb, [cb]),
}));
jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  saveFood: jest.fn(),
  logMeal: jest.fn(),
}));

type Figures = Partial<Record<'protein' | 'carbs' | 'fat', string>>;
const ALL: Figures = { protein: '12', carbs: '30', fat: '8' };
const LABEL = { protein: 'Protein (g)', carbs: 'Carbs (g)', fat: 'Fat (g)' } as const;

beforeEach(() => {
  jest.mocked(saveFood).mockClear();
  jest.mocked(logMeal).mockClear();
});

/** The form, opened with a meal so Save would also log, filled with a name, `calories` and `figures`. */
function fill(figures: Figures, calories = '250') {
  const tree = renderScreen(<CustomFoodScreen />);
  const field = (label: string) => findAll(tree, (p) => p.label === label)[0];
  act(() => {
    (field(en.food.nameField).props.onChangeText as (v: string) => void)('Test wrap');
    (field(en.customFood.caloriesLabel).props.onChangeText as (v: string) => void)(calories);
    for (const [key, value] of Object.entries(figures)) {
      (field(LABEL[key as keyof Figures]).props.onChangeText as (v: string) => void)(value);
    }
  });
  const save = buttonWithTitle(tree, en.customFood.saveButton)!;
  const shows = (text: string) => findAll(tree, (p) => [p.children].flat().includes(text)).length > 0;
  return { save, shows, field };
}

test.each(['protein', 'carbs', 'fat'] as const)('blank %s: a dash, the reason, Save off, nothing saved or logged', (blank) => {
  const figures: Figures = { ...ALL };
  delete figures[blank];
  const { save, shows, field } = fill(figures);

  expect(field(LABEL[blank]).props.placeholder).toBe('–');
  expect(shows(en.customFood.macrosNeeded)).toBe(true);
  expect(save.props.disabled).toBe(true);
  act(() => (save.props.onPress as () => void)());
  expect(saveFood).not.toHaveBeenCalled();
  expect(logMeal).not.toHaveBeenCalled();
});

test.each(['', '  '])('blank energy %j: its own reason, Save off, nothing saved or logged', (calories) => {
  const { save, shows } = fill(ALL, calories);

  expect(shows(en.customFood.caloriesNeeded)).toBe(true);
  expect(shows(en.customFood.macrosNeeded)).toBe(false);
  expect(save.props.disabled).toBe(true);
  act(() => (save.props.onPress as () => void)());
  expect(saveFood).not.toHaveBeenCalled();
  expect(logMeal).not.toHaveBeenCalled();
});

test('blank energy and blank macros: one reason at a time, energy first', () => {
  const { shows } = fill({}, '');

  expect(shows(en.customFood.caloriesNeeded)).toBe(true);
  expect(shows(en.customFood.macrosNeeded)).toBe(false);
});

test('all three typed, a 0 among them: saved and logged with the typed figures', () => {
  const { save, shows } = fill({ protein: '12', carbs: '30', fat: '0' });

  expect(shows(en.customFood.macrosNeeded)).toBe(false);
  expect(shows(en.customFood.caloriesNeeded)).toBe(false);
  expect(save.props.disabled).toBe(false);
  act(() => (save.props.onPress as () => void)());
  const figures = { name: 'Test wrap', calories: 250, protein: 12, carbs: 30, fat: 0 };
  expect(saveFood).toHaveBeenCalledWith(expect.objectContaining({ ...figures, servingG: 100 }));
  expect(logMeal).toHaveBeenCalledWith('Lunch', expect.objectContaining({ ...figures, quantityG: 100 }), 'manual');
});
