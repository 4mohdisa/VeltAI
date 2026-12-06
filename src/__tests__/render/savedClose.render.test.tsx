// Row 31: the My dishes sheet's close (src/app/food/saved.tsx) goes back to the screen
// behind it, or to the Food tab when it was opened with nothing behind it, where it
// used to do nothing. Mounts the real screen, with the saved foods read mocked.
import { router } from 'expo-router';

import SavedFoodsScreen from '@/app/food/saved';
import { useSavedFoods } from '@/lib/data';
import { act, findAll, renderScreen } from './helpers';

let mockCanGoBack = true;
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => mockCanGoBack },
  useLocalSearchParams: () => ({}),
  useFocusEffect: (cb: () => void) => jest.requireActual<typeof import('react')>('react').useEffect(cb, [cb]),
}));
jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  useSavedFoods: jest.fn(),
}));

function pressClose() {
  (useSavedFoods as jest.Mock).mockReturnValue({ data: [], isLoading: false, error: null, refetch: jest.fn() });
  const tree = renderScreen(<SavedFoodsScreen />);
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
