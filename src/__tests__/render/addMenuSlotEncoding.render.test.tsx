// Add menu (src/app/food/add.tsx): the ?slot= it forwards is URL encoded, so a slot
// holding a space or "&" stays one value and cannot add a query param of its own. It
// used to be pasted in raw. The shared expo-router mock answers {} for params, so it
// is overridden here, as in foodAddTitle.render.test.tsx.
import { router } from 'expo-router';

import AddMealScreen from '@/app/food/add';
import { findAll, renderScreen } from './helpers';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({ slot: 'Late snack&focus=x' }),
  usePathname: () => '/food/add',
  Href: {},
}));

const press = (label: string) => {
  const tree = renderScreen(<AddMealScreen />);
  (findAll(tree, (p) => typeof p.accessibilityLabel === 'string' && p.accessibilityLabel.startsWith(`${label}. `))[0].props
    .onPress as () => void)();
};

test('a slot with a space and "&" is encoded after "?"', () => {
  press('Quick add');
  expect(router.replace).toHaveBeenLastCalledWith('/food/quick-add?slot=Late%20snack%26focus%3Dx');
});

test('a slot with a space and "&" is encoded after a route\'s own query', () => {
  press('Search foods');
  expect(router.replace).toHaveBeenLastCalledWith('/(tabs)/food?focus=search&slot=Late%20snack%26focus%3Dx');
});
