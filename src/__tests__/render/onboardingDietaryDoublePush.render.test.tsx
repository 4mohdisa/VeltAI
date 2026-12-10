// Row 31, round 652: a quick second tap on Continue must not push Preview a second time;
// Back from it would land on another Preview instead of Dietary. Coming back to Dietary
// arms Continue again.
import { router } from 'expo-router';

import DietaryScreen from '@/app/onboarding/dietary';
import en from '@/lib/i18n/locales/en.json';
import { act, buttonWithTitle, renderScreen } from './helpers';

const mockFocusCallbacks = new Set<() => void>();
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
  usePathname: () => '/onboarding/dietary',
  useFocusEffect: (cb: () => void) => {
    mockFocusCallbacks.add(cb);
    jest.requireActual('react').useEffect(cb, [cb]);
  },
  Href: {},
}));

beforeEach(() => {
  mockFocusCallbacks.clear();
});

const pressContinue = (tree: ReturnType<typeof renderScreen>) =>
  buttonWithTitle(tree, en.onboarding.measurements.continue)!.props.onPress as () => void;

test('two quick taps on Continue push Preview once', () => {
  const tree = renderScreen(<DietaryScreen />);
  const tap = pressContinue(tree);

  act(() => {
    tap();
    tap();
  });

  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith('/onboarding/preview');
});

test('coming back to Dietary lets Continue move on again', () => {
  const tree = renderScreen(<DietaryScreen />);

  act(() => pressContinue(tree)());
  act(() => mockFocusCallbacks.forEach((cb) => cb()));
  act(() => pressContinue(tree)());

  expect(router.push).toHaveBeenCalledTimes(2);
});
