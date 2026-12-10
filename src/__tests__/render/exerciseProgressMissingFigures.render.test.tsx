// Row 31, round 627: the exercise progress History card (src/app/gym/exercise-progress.tsx). A
// weight, reps or sets figure a session has no record of is unknown: it shows as a dash, never as
// a 0 nobody lifted, and its bar is not drawn as a zero. Real screen; the two API reads are mocked.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import ExerciseProgressScreen from '@/app/gym/exercise-progress';
import { color } from '@/lib/design/tokens';
import { act, findAll, renderScreen, unmountAll } from './helpers';

const mockGetExerciseProgress = jest.fn();
const mockGetExercises = jest.fn();
jest.mock('@/lib/api', () => ({
  api: {
    gym: {
      getExerciseProgress: (...args: unknown[]) => mockGetExerciseProgress(...args),
      getExercises: (...args: unknown[]) => mockGetExercises(...args),
    },
  },
}));

const mockParams = jest.fn((): { name?: string } => ({}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => mockParams(),
  usePathname: () => '/gym/exercise-progress',
  Href: {},
}));

jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const DASH = '–';
const MIN_BAR = '7%';

type Tree = ReturnType<typeof renderScreen>;
const render = async (name: string, progress: unknown) => {
  mockParams.mockReturnValue({ name });
  mockGetExercises.mockResolvedValue([]);
  mockGetExerciseProgress.mockResolvedValue(progress);
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ExerciseProgressScreen />
    </SafeAreaProvider>,
  );
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
  return tree;
};
// Every text on screen in order, each once (a Text and its host node carry the same children).
const texts = (tree: Tree) =>
  findAll(tree, (p) => typeof p.children === 'string')
    .map((n) => n.props.children as string)
    .filter((s, i, all) => s !== all[i - 1]);
const besideLabel = (tree: Tree, label: string, offset: number) => {
  const text = texts(tree);
  return text[text.indexOf(label) + offset];
};
const newestBarHeight = (tree: Tree) => {
  const bars = findAll(tree, (p) => {
    const style = p.style as { backgroundColor?: string; height?: unknown } | undefined;
    return style?.backgroundColor === color.primary && style.height !== undefined;
  });
  return (bars[bars.length - 1].props.style as { height: string | number }).height;
};

beforeEach(() => {
  mockGetExerciseProgress.mockReset();
  mockGetExercises.mockReset();
});

afterEach(unmountAll);

test('a latest session with no weight, after weighted ones, shows a dash and no zero bar', async () => {
  const tree = await render('Bench press', {
    exercise_name: 'Bench press',
    trend: 'improving',
    personal_best: { weight: 80, reps: 5, date: '2026-11-10' },
    history: [
      { date: '2026-11-01', weight: 70, reps: 8, sets: 3 },
      { date: '2026-11-08', weight: 75, reps: 8, sets: 3 },
      { date: '2026-11-15', weight: null, reps: 8, sets: 3 },
    ],
  });

  expect(texts(tree).includes('0 kg')).toBe(false);
  expect(besideLabel(tree, 'Latest session', -1)).toBe(DASH);
  expect(newestBarHeight(tree) === MIN_BAR).toBe(false);
});

test('a bodyweight best-reps session with no sets recorded shows a dash, not 0 sets', async () => {
  const tree = await render('Pull-up', {
    exercise_name: 'Pull-up',
    trend: 'improving',
    personal_best: null,
    history: [
      { date: '2026-11-01', weight: null, reps: 6, sets: 3 },
      { date: '2026-11-08', weight: null, reps: 7, sets: 3 },
      { date: '2026-11-15', weight: null, reps: 12, sets: null },
    ],
  });

  expect(texts(tree).some((s) => s.startsWith('0 sets'))).toBe(false);
  expect(besideLabel(tree, 'Best set', 1)).toBe(DASH);
});
