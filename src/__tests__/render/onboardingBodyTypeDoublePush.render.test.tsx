// Row 31, round 647: under Reduce Motion the Body type step moves on at once, so a quick
// second tap on a card must not push Targets a second time; Back from it would land on
// another Targets instead of Body type. Coming back to Body type arms the push again.
import { router } from 'expo-router';

import BodyTypeScreen from '@/app/onboarding/body-type';
import en from '@/lib/i18n/locales/en.json';
import { useOnboardingStore } from '@/lib/stores/onboarding';
import { act, findAll, renderScreen } from './helpers';

const mockFocusCallbacks = new Set<() => void>();
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
  usePathname: () => '/onboarding/body-type',
  useFocusEffect: (cb: () => void) => {
    mockFocusCallbacks.add(cb);
    jest.requireActual('react').useEffect(cb, [cb]);
  },
  Href: {},
}));
jest.mock('@/lib/design/reduceMotion', () => ({ useReduceMotion: jest.fn(() => true) }));

beforeEach(() => {
  mockFocusCallbacks.clear();
  useOnboardingStore.getState().reset();
});

const pressCard = (tree: ReturnType<typeof renderScreen>, label: string) =>
  findAll(tree, (p) => p.accessibilityLabel === label && typeof p.onPress === 'function')[0].props
    .onPress as () => void;

test('two quick taps on a body type card under Reduce Motion push Targets once', () => {
  const tree = renderScreen(<BodyTypeScreen />);
  const tap = pressCard(tree, en.onboarding.bodyType.skinnyFat);

  act(() => {
    tap();
    tap();
  });

  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith('/onboarding/targets');
  expect(useOnboardingStore.getState().body_type).toBe('skinny_fat');
});

test('coming back to Body type lets a pick move on again', () => {
  const tree = renderScreen(<BodyTypeScreen />);

  act(() => pressCard(tree, en.onboarding.bodyType.average)());
  act(() => mockFocusCallbacks.forEach((cb) => cb()));
  act(() => pressCard(tree, en.onboarding.bodyType.muscular)());

  expect(router.push).toHaveBeenCalledTimes(2);
  expect(useOnboardingStore.getState().body_type).toBe('muscular');
});
