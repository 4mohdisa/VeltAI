// Row 17, decision (b): the AI rationale card is dropped from the Plan screen
// for v1 — there is no backend that generates it, so it never shows, even in
// dev where the timeline itself still uses mock data.
// Row 31: a quick second tap on a meal pushes the Add sheet once per visit.
// Row 31 soak round 10: with no plan, which is every release build until the server
// makes one, the screen shows the empty state and nothing to tap.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import PlanDetailScreen from '@/app/dashboard/plan';
import en from '@/lib/i18n/locales/en.json';
import type { PlanEntry } from '@/lib/mock/data';
import { act, allText, findAll, renderScreen } from './helpers';

const LUNCH: PlanEntry = { time: '12:30', title: 'Lunch', kind: 'meal', targetKcal: 600 };
const GYM: PlanEntry = { time: '18:00', title: 'Gym', kind: 'gym' };

let mockPlan: PlanEntry[] = [LUNCH];
jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  usePlan: () => ({ plan: mockPlan, reason: null }),
}));

beforeEach(() => {
  mockPlan = [LUNCH];
});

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

test('no plan: the empty state shows, with no timeline row and nothing to tap but Back', () => {
  mockPlan = [];
  const tree = renderPlan();
  const text = allText(tree);

  expect(text).toContain(en.plan.emptyTitle);
  expect(text).toContain(en.plan.emptyMessage);
  expect(text).not.toContain(en.plan.suggested);
  const tappable = findAll(tree, (p) => typeof p.accessibilityLabel === 'string' && typeof p.onPress === 'function');
  expect(new Set(tappable.map((n) => n.props.accessibilityLabel))).toEqual(new Set([en.common.goBack]));
});

test('a plan: the empty state is gone, a meal can be added and a gym slot is not tappable', () => {
  mockPlan = [LUNCH, GYM];
  const tree = renderPlan();
  const text = allText(tree);

  expect(text).not.toContain(en.plan.emptyTitle);
  expect(text).toContain('Lunch');
  expect(text).toContain('Gym');
  expect(findAll(tree, (p) => p.accessibilityLabel === 'Add Lunch' && typeof p.onPress === 'function').length).toBeGreaterThan(0);
  expect(findAll(tree, (p) => p.accessibilityLabel === 'Add Gym')).toHaveLength(0);
});
