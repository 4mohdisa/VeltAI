// Row 31: the Add menu sheet's close (src/app/food/add.tsx) goes back to the screen
// behind it, or to the Food tab when it was opened with nothing behind it, where it
// used to do nothing. Mounts the real screen; it makes no API calls.
import { router } from 'expo-router';

import AddMealScreen from '@/app/food/add';
import { act, findAll, renderScreen } from './helpers';

let mockCanGoBack = true;
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => mockCanGoBack },
  useLocalSearchParams: () => ({}),
}));

function pressClose() {
  const tree = renderScreen(<AddMealScreen />);
  jest.clearAllMocks();
  const [sheet] = findAll(tree, (p) => typeof p.onClose === 'function');
  act(() => (sheet.props.onClose as () => void)());
}

test('close with nothing behind the sheet goes to the Food tab', () => {
  mockCanGoBack = false;
  pressClose();
  expect(router.back).not.toHaveBeenCalled();
  expect(router.replace).toHaveBeenCalledWith('/(tabs)/food');
});

test('close with a screen behind the sheet goes back to it', () => {
  mockCanGoBack = true;
  pressClose();
  expect(router.back).toHaveBeenCalledTimes(1);
  expect(router.replace).not.toHaveBeenCalled();
});
