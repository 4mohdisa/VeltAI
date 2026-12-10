// Row 31, round 650: a quick second tap on Continue must not push Body type a second time;
// Back from it would land on another Body type instead of Measurements. Coming back to
// Measurements arms Continue again.
import { router } from 'expo-router';

import MeasurementsScreen from '@/app/onboarding/measurements';
import en from '@/lib/i18n/locales/en.json';
import { useOnboardingStore } from '@/lib/stores/onboarding';
import { act, buttonWithTitle, renderScreen } from './helpers';

const mockFocusCallbacks = new Set<() => void>();
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), dismissTo: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
  usePathname: () => '/onboarding/measurements',
  useFocusEffect: (cb: () => void) => {
    mockFocusCallbacks.add(cb);
    jest.requireActual('react').useEffect(cb, [cb]);
  },
  Href: {},
}));

beforeEach(() => {
  mockFocusCallbacks.clear();
  useOnboardingStore.getState().reset();
  useOnboardingStore.setState({ goal: 'track', age: 30, sex: 'female', height_cm: 170, weight_kg: 65 });
});

const pressContinue = (tree: ReturnType<typeof renderScreen>) =>
  buttonWithTitle(tree, en.onboarding.measurements.continue)!.props.onPress as () => void;

test('two quick taps on Continue push Body type once', () => {
  const tree = renderScreen(<MeasurementsScreen />);
  const tap = pressContinue(tree);

  act(() => {
    tap();
    tap();
  });

  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith('/onboarding/body-type');
});

test('coming back to Measurements lets Continue move on again', () => {
  const tree = renderScreen(<MeasurementsScreen />);

  act(() => pressContinue(tree)());
  act(() => mockFocusCallbacks.forEach((cb) => cb()));
  act(() => pressContinue(tree)());

  expect(router.push).toHaveBeenCalledTimes(2);
});
