// Row 31, round 657: a quick second tap on Accept must not push the paywall a second time,
// and a second tap on Go back (shown when a measurement is missing) must not push
// Measurements twice. Coming back to Targets arms the push again.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import TargetsScreen from '@/app/onboarding/targets';
import en from '@/lib/i18n/locales/en.json';
import { useOnboardingStore } from '@/lib/stores/onboarding';
import { act, buttonWithTitle, renderScreen } from './helpers';

const mockFocusCallbacks = new Set<() => void>();
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
  usePathname: () => '/onboarding/targets',
  useFocusEffect: (cb: () => void) => {
    mockFocusCallbacks.add(cb);
    jest.requireActual('react').useEffect(cb, [cb]);
  },
  Href: {},
}));

beforeEach(() => {
  mockFocusCallbacks.clear();
  useOnboardingStore.getState().reset();
  useOnboardingStore.setState({ age: 30, sex: 'female', height_cm: 170, weight_kg: 65, activity_level: 'moderate', goal: 'track' });
});

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const renderTargets = () =>
  renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <TargetsScreen />
    </SafeAreaProvider>,
  );

const press = (tree: ReturnType<typeof renderScreen>, title: string) =>
  buttonWithTitle(tree, title)!.props.onPress as () => void;

test('two quick taps on Accept push the paywall once', () => {
  const tree = renderTargets();
  const tap = press(tree, en.onboarding.targets.accept);

  act(() => {
    tap();
    tap();
  });

  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith('/onboarding/paywall');
});

test('coming back to Targets lets Accept move on again', () => {
  const tree = renderTargets();

  act(() => press(tree, en.onboarding.targets.accept)());
  act(() => mockFocusCallbacks.forEach((cb) => cb()));
  act(() => press(tree, en.onboarding.targets.accept)());

  expect(router.push).toHaveBeenCalledTimes(2);
});

test('two quick taps on Go back with a missing height push Measurements once', () => {
  useOnboardingStore.setState({ height_cm: null });
  const tree = renderTargets();
  const tap = press(tree, en.common.goBack);

  act(() => {
    tap();
    tap();
  });

  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith('/onboarding/measurements');
});
