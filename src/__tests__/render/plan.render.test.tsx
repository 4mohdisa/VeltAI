// Row 17, decision (b): the AI rationale card is dropped from the Plan screen
// for v1 — there is no backend that generates it, so it never shows, even in
// dev where the timeline itself still uses mock data.
// Row 31: a quick second tap on a meal pushes the Add sheet once per visit.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import PlanDetailScreen from '@/app/dashboard/plan';
import type { PlanEntry } from '@/lib/mock/data';
import { act, allText, findAll, renderScreen } from './helpers';

const LUNCH: PlanEntry = { time: '12:30', title: 'Lunch', kind: 'meal', targetKcal: 600 };

jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  usePlan: () => ({ plan: [LUNCH], reason: null }),
}));

// The last focus callback, so a test can bring the screen back into focus.
let mockRefocus: () => void = () => undefined;
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
  useFocusEffect: (cb: () => void) => {
    mockRefocus = cb;
    jest.requireActual('react').useEffect(cb, [cb]);
  },
  usePathname: () => '/dashboard/plan',
  Href: {},
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const renderPlan = () =>
  renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <PlanDetailScreen />
    </SafeAreaProvider>,
  );

const addLunch = (tree: ReturnType<typeof renderPlan>) =>
  findAll(tree, (p) => p.accessibilityLabel === 'Add Lunch' && typeof p.onPress === 'function')[0].props.onPress as () => void;

test('plan screen does not render the AI rationale card', () => {
  const text = allText(renderPlan());
  expect(text).not.toContain('Why this plan');
  expect(text).not.toContain('gym attendance');
});

test('a double tap on a meal opens the Add sheet once', () => {
  const tree = renderPlan();
  const tap = addLunch(tree);
  act(() => {
    tap();
    tap();
  });
  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith({ pathname: '/food/add', params: { slot: 'Lunch' } });
});

test('back on the plan screen, a meal opens the Add sheet again', () => {
  const tree = renderPlan();
  act(() => addLunch(tree)());
  act(() => mockRefocus());
  act(() => addLunch(tree)());
  expect(router.push).toHaveBeenCalledTimes(2);
});
