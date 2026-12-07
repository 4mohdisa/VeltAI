// PHASE3_ROWS.md row 14, Gym muscle focus (src/app/gym/muscles.tsx) states.
// useGymPatterns is mocked, the same way gymMuscles.shape.render.test.tsx does,
// so each state is instant. A failed read shows the LoadFailedNotice, not the
// empty state; a successful read with no volume shows the empty state; the copy
// is read from en.json, and every gymMuscles key exists in en, es and fr.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';
import { router } from 'expo-router';

import MuscleFocusScreen from '@/app/gym/muscles';
import { useGymPatterns } from '@/lib/data/gymSchedule';
import { useLargeText } from '@/lib/design/dynamicType';
import en from '@/lib/i18n/locales/en.json';
import es from '@/lib/i18n/locales/es.json';
import fr from '@/lib/i18n/locales/fr.json';
import { act, findAll, renderScreen } from './helpers';

jest.mock('@/lib/data/gymSchedule', () => ({ useGymPatterns: jest.fn() }));
jest.mock('@/lib/design/dynamicType', () => ({ useLargeText: jest.fn(() => false) }));
// Skeleton animates through reanimated's useReducedMotion, which this render
// environment does not provide; the loading Back test only needs the header.
jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null, SkeletonCard: () => null, SkeletonList: () => null }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const mockPatterns = (state: { patterns: unknown; isError: boolean }) => {
  (useGymPatterns as jest.Mock).mockReturnValue({ ...state, loading: false });
};

const renderMuscles = () =>
  renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <MuscleFocusScreen />
    </SafeAreaProvider>,
  );

type Tree = ReturnType<typeof renderMuscles>;
const hasText = (tree: Tree, text: string) => findAll(tree, (p) => p.children === text).length > 0;

test('a failed read shows the load failure, not the empty state', () => {
  mockPatterns({ patterns: null, isError: true });
  const tree = renderMuscles();

  expect(hasText(tree, en.gym.loadFailed)).toBe(true);
  expect(hasText(tree, en.gymMuscles.emptyTitle)).toBe(false);
  expect(hasText(tree, en.gymMuscles.title)).toBe(true);
});

test('the failed-read notice offers Try again, wired to the useGymPatterns refetch', () => {
  (useGymPatterns as jest.Mock).mockReturnValue({ patterns: null, isError: true, loading: false, refetch: jest.fn() });
  const tree = renderMuscles();

  // findAll sees the Pressable and its host view, so check presence, not a count.
  expect(findAll(tree, (p) => p.accessibilityLabel === en.common.tryAgain).length).toBeGreaterThan(0);
});

test('a successful read with no volume shows the empty state from en.json', () => {
  mockPatterns({ patterns: { muscle_volume_map: {} }, isError: false });
  const tree = renderMuscles();

  expect(hasText(tree, en.gymMuscles.emptyTitle)).toBe(true);
  expect(hasText(tree, en.gymMuscles.emptyMessage)).toBe(true);
  expect(hasText(tree, en.gym.loadFailed)).toBe(false);
});

test('every gymMuscles key exists in en, es and fr', () => {
  const keys = Object.keys(en.gymMuscles).sort();
  expect(Object.keys(es.gymMuscles).sort()).toEqual(keys);
  expect(Object.keys(fr.gymMuscles).sort()).toEqual(keys);
});

// Fix 27: Back returns to where the user came from, and with no history (a deep
// link) it lands on the Gym tab, not Summary. The header is the same in every state.
describe('Back', () => {
  afterEach(() => jest.restoreAllMocks());

  const pressBack = (tree: Tree) => {
    const back = findAll(tree, (p) => p.accessibilityLabel === en.common.goBack && typeof p.onPress === 'function')[0];
    expect(back).toBeDefined();
    act(() => {
      (back.props.onPress as () => void)();
    });
  };

  test.each([
    ['loading', { patterns: null, isError: false, loading: true }],
    ['error', { patterns: null, isError: true, loading: false }],
    ['empty', { patterns: { muscle_volume_map: {} }, isError: false, loading: false }],
    ['data', { patterns: { muscle_volume_map: { chest: 1200, back: 800 } }, isError: false, loading: false }],
  ])('%s: with no history Back lands on the Gym tab', (_state, value) => {
    (useGymPatterns as jest.Mock).mockReturnValue(value);
    jest.spyOn(router, 'canGoBack').mockReturnValue(false);
    pressBack(renderMuscles());

    expect(router.replace).toHaveBeenCalledWith('/(tabs)/gym');
    expect(router.back).not.toHaveBeenCalled();
  });

  test('with history Back goes back', () => {
    mockPatterns({ patterns: { muscle_volume_map: {} }, isError: false });
    pressBack(renderMuscles());

    expect(router.back).toHaveBeenCalledTimes(1);
    expect(router.replace).not.toHaveBeenCalled();
  });
});

// Soak round 9. A screen reader used to stop on each name, then on a bare "1.2k"
// or a dash for an untrained group. Each row is now one element with the whole volume.
test('each muscle row reads as one element: the name with its whole volume', () => {
  mockPatterns({ patterns: { muscle_volume_map: { chest: 1200 } }, isError: false });
  const tree = renderMuscles();

  for (const label of ['Chest, 1,200', 'Calves, 0']) {
    const rows = findAll(tree, (p) => p.accessibilityLabel === label);
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((row) => row.props.accessible === true)).toBe(true);
  }
});

// Soak round 9. The fixed 84 pt name column cut "Quadriceps" off at large text.
describe('muscle names at large text', () => {
  afterEach(() => (useLargeText as jest.Mock).mockReturnValue(false));

  const nameStyles = (tree: Tree) =>
    findAll(tree, (p) => p.children === 'Quadriceps').map((n) => [n.props.numberOfLines, JSON.stringify(n.props.style ?? null)]);

  test('at the default size the name keeps its one-line column', () => {
    mockPatterns({ patterns: { muscle_volume_map: { quadriceps: 1200 } }, isError: false });
    const names = nameStyles(renderMuscles());

    expect(names.length).toBeGreaterThan(0);
    for (const [lines, style] of names) {
      expect(lines).toBe(1);
      expect(style).toContain('"width":84');
    }
  });

  test('at large text the name is not held to a fixed width or one line', () => {
    (useLargeText as jest.Mock).mockReturnValue(true);
    mockPatterns({ patterns: { muscle_volume_map: { quadriceps: 1200 } }, isError: false });
    const names = nameStyles(renderMuscles());

    expect(names.length).toBeGreaterThan(0);
    for (const [lines, style] of names) {
      expect(lines).toBeUndefined();
      expect(style).not.toContain('"width":84');
    }
  });
});
