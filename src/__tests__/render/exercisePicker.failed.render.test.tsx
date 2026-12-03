// PHASE3_ROWS.md row 17 gap 3, ExercisePicker (src/components/gym/ExercisePicker.tsx):
// a failed library read shows the LoadFailedNotice (gym.loadFailed), not the
// "No exercises found" claim, with a Retry that reads the library again; a
// successful empty library still shows it. Loading shows the skeleton rows, and
// a loaded library lists its exercises.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import { ExercisePicker } from '@/components/gym/ExercisePicker';
import en from '@/lib/i18n/locales/en.json';
import type { ExerciseLibraryItem } from '@/lib/types';
import { act, findAll, renderScreen } from './helpers';

const mockUseExercises = jest.fn();
jest.mock('@/lib/data/gymSchedule', () => ({
  useExercises: () => mockUseExercises(),
}));

// Skeleton animates through reanimated's useReducedMotion, which this render
// environment does not provide; a plain stand-in keeps its props to find.
jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

// The FlatList holds a circular prop, so allText cannot serialise it; collect
// the rendered text children instead.
function renderPicker() {
  return renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ExercisePicker visible onClose={jest.fn()} onPick={jest.fn()} />
    </SafeAreaProvider>,
  );
}

function renderedText(): string[] {
  return findAll(renderPicker(), (p) => typeof p.children === 'string').map((n) => String(n.props.children));
}

const bench: ExerciseLibraryItem = {
  id: 'ex1',
  name: 'Bench press',
  muscle_group_primary: 'chest',
  muscle_groups_secondary: [],
  category: 'compound',
  exercise_type: 'strength',
  equipment: 'Barbell',
  difficulty: '',
  description: '',
  met_value: 5,
};

test('a failed library read shows the load-failed notice with a Retry that reads it again', () => {
  const refetch = jest.fn();
  mockUseExercises.mockReturnValue({ exercises: [], loading: false, isError: true, refetch });
  const tree = renderPicker();
  const text = findAll(tree, (p) => typeof p.children === 'string').map((n) => String(n.props.children));

  expect(text).toContain(en.gym.loadFailed);
  expect(text).not.toContain(en.exercisePicker.noResults);
  const retry = findAll(tree, (p) => p.accessibilityLabel === en.common.tryAgain && typeof p.onPress === 'function')[0];
  act(() => (retry.props.onPress as () => void)());
  expect(refetch).toHaveBeenCalledTimes(1);
});

test('a library still loading shows the skeleton rows, not a notice or No exercises found', () => {
  mockUseExercises.mockReturnValue({ exercises: [bench], loading: true, isError: false, refetch: jest.fn() });
  const tree = renderPicker();
  const text = findAll(tree, (p) => typeof p.children === 'string').map((n) => String(n.props.children));

  expect(findAll(tree, (p) => p.width === '80%' && p.height === 18)).not.toHaveLength(0);
  expect(text).not.toContain(bench.name);
  expect(text).not.toContain(en.gym.loadFailed);
  expect(text).not.toContain(en.exercisePicker.noResults);
});

test('a loaded library lists its exercises', () => {
  mockUseExercises.mockReturnValue({ exercises: [bench], loading: false, isError: false, refetch: jest.fn() });
  const text = renderedText();

  expect(text).toContain(bench.name);
  expect(text).toContain(bench.equipment);
  expect(text).not.toContain(en.gym.loadFailed);
  expect(text).not.toContain(en.exercisePicker.noResults);
});

test('a successful empty library still shows No exercises found', () => {
  mockUseExercises.mockReturnValue({ exercises: [], loading: false, isError: false, refetch: jest.fn() });
  const text = renderedText();

  expect(text).toContain(en.exercisePicker.noResults);
  expect(text).not.toContain(en.gym.loadFailed);
});
