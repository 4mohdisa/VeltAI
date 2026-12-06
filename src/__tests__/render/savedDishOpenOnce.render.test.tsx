// PHASE4_ROWS.md row 31, round 1630: tapping a dish on My dishes (src/app/food/saved.tsx) pushed the
// detail sheet on every tap, so a quick second tap stacked a second sheet that could log the dish
// again after the first had logged and gone. It now opens once per visit, as the Food tab's rows do.
import { router } from 'expo-router';

import SavedFoodsScreen from '@/app/food/saved';
import { useSavedFoods } from '@/lib/data';
import en from '@/lib/i18n/locales/en.json';
import { act, findAll, renderScreen } from './helpers';

jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  useSavedFoods: jest.fn(),
}));

const dish = { id: 'sf_oats', name: 'Oats', servingG: 250, calories: 320, protein: 28, carbs: 40, fat: 8 };

test('two quick taps on a dish open its sheet once', () => {
  (useSavedFoods as jest.Mock).mockReturnValue({ data: [dish], isLoading: false, error: null, refetch: jest.fn() });
  const tree = renderScreen(<SavedFoodsScreen />);
  const row = findAll(tree, (p) => p.accessibilityLabel === en.food.savedEditLabel.replace('{{name}}', 'Oats') && typeof p.onPress === 'function')[0];

  act(() => {
    row.props.onPress();
    row.props.onPress();
  });

  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith('/food/detail');
});
