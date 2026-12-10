// Row 31, round 656: a quick second tap on Continue must not push Dietary a second time;
// Back from it would land on another Dietary instead of Cuisine. Coming back to Cuisine
// arms Continue again.
import { router } from 'expo-router';

import CuisineScreen from '@/app/onboarding/cuisine';
import en from '@/lib/i18n/locales/en.json';
import { useOnboardingStore } from '@/lib/stores/onboarding';
import { act, buttonWithTitle, renderScreen } from './helpers';

const mockFocusCallbacks = new Set<() => void>();
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
  usePathname: () => '/onboarding/cuisine',
  useFocusEffect: (cb: () => void) => {
    mockFocusCallbacks.add(cb);
    jest.requireActual('react').useEffect(cb, [cb]);
  },
  Href: {},
}));

beforeEach(() => {
  mockFocusCallbacks.clear();
  useOnboardingStore.getState().reset();
  useOnboardingStore.getState().setCuisines(['south_asian']);
});

const pressContinue = (tree: ReturnType<typeof renderScreen>) =>
  buttonWithTitle(tree, en.onboarding.measurements.continue)!.props.onPress as () => void;

test('two quick taps on Continue push Dietary once', () => {
  const tree = renderScreen(<CuisineScreen />);
  const tap = pressContinue(tree);

  act(() => {
    tap();
    tap();
  });

  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith('/onboarding/dietary');
});

test('coming back to Cuisine lets Continue move on again', () => {
  const tree = renderScreen(<CuisineScreen />);

  act(() => pressContinue(tree)());
  act(() => mockFocusCallbacks.forEach((cb) => cb()));
  act(() => pressContinue(tree)());

  expect(router.push).toHaveBeenCalledTimes(2);
});
