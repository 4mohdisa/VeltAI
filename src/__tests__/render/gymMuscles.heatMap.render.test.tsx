// PHASE4_ROWS.md row 39 item 1: the Muscle focus screen (src/app/gym/muscles.tsx)
// draws a front and a back BodyFigure shaded from muscle_volume_map, each group
// at its share of the busiest group's volume. The figures show only with data,
// and are decorative: the bars below carry the numbers. useGymPatterns is mocked
// as in gymMuscles.render.test.tsx; BodyFigure is real (it is drawn, not an image).
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import MuscleFocusScreen from '@/app/gym/muscles';
import { useGymPatterns } from '@/lib/data/gymSchedule';
import { categoryAccent } from '@/lib/design/tokens';
import en from '@/lib/i18n/locales/en.json';
import { findAll, renderScreen } from './helpers';

jest.mock('@/lib/data/gymSchedule', () => ({ useGymPatterns: jest.fn() }));
// Skeleton animates through reanimated's useReducedMotion, which this render
// environment does not provide.
jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null, SkeletonCard: () => null, SkeletonList: () => null }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const renderWith = (state: { patterns: unknown; loading?: boolean }) => {
  (useGymPatterns as jest.Mock).mockReturnValue({ loading: false, isError: false, refetch: jest.fn(), ...state });
  return renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <MuscleFocusScreen />
    </SafeAreaProvider>,
  );
};

type Tree = ReturnType<typeof renderWith>;
const HIGHLIGHT = 'body-figure-highlight-';
const figures = (tree: Tree) => findAll(tree, (p) => p.testID === 'body-figure' && p.viewBox !== undefined);
/** Highlighted region → strength, for the regions drawn in the accent. The colour
 *  check keeps to the shapes BodyFigure renders; react-native-svg's own host
 *  nodes repeat the testID with the colour already turned into a number. */
const heat = (tree: Tree): Record<string, number> =>
  Object.fromEntries(
    findAll(
      tree,
      (p) => String(p.testID).startsWith(HIGHLIGHT) && (p.fill ?? p.stroke) === categoryAccent.streak,
    ).map((n) => [String(n.props.testID).slice(HIGHLIGHT.length), n.props.opacity as number]),
  );
const hasText = (tree: Tree, text: string) => findAll(tree, (p) => p.children === text).length > 0;

test('loading: no figures yet', () => {
  const tree = renderWith({ patterns: null, loading: true });
  expect(figures(tree)).toHaveLength(0);
});

test('no sessions: the empty state, and no figures', () => {
  const tree = renderWith({ patterns: { muscle_volume_map: {} } });
  expect(hasText(tree, en.gymMuscles.emptyTitle)).toBe(true);
  expect(figures(tree)).toHaveLength(0);
});

test('front groups shade the front figure by their share of the busiest group', () => {
  const tree = renderWith({ patterns: { muscle_volume_map: { chest: 4000, quadriceps: 2000, core: 1000 } } });
  expect(heat(tree)).toEqual({ chest: 1, 'thigh-left': 0.5, 'thigh-right': 0.5, core: 0.25 });
});

test('back groups shade the back figure by their share of the busiest group', () => {
  const tree = renderWith({ patterns: { muscle_volume_map: { back: 3000, glutes: 1500, calves: 750 } } });
  expect(heat(tree)).toEqual({ back: 1, glutes: 0.5, 'lower-leg-left': 0.25, 'lower-leg-right': 0.25 });
});

test('with data there is one front and one back figure, both decorative, above the bars', () => {
  const tree = renderWith({ patterns: { muscle_volume_map: { chest: 4000 } } });
  const drawn = figures(tree);
  expect(drawn).toHaveLength(2);
  for (const figure of drawn) {
    expect(figure.props.accessible).toBe(false);
    expect(figure.props.accessibilityLabel).toBeUndefined();
    expect(figure.props.accessibilityElementsHidden).toBe(true);
  }
  expect(findAll(tree, (p) => p.testID === 'body-figure-chest').length).toBeGreaterThan(0);
  expect(findAll(tree, (p) => p.testID === 'body-figure-back').length).toBeGreaterThan(0);
  expect(hasText(tree, 'Chest')).toBe(true);
});
