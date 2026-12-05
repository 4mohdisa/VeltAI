// Row 31, round 1533: Exercise progress opened with no exercise name has nothing to
// look up, so it must not read the whole exercise library; it shows the History empty
// state. @/lib/api is mocked, so the real useExerciseProgress and useExercises run.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import ExerciseProgressScreen from '@/app/gym/exercise-progress';
import en from '@/lib/i18n/locales/en.json';
import { act, allText, renderScreen } from './helpers';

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
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
}));
jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

test('with no exercise name, the library is never read and the empty state shows', async () => {
  mockGetExercises.mockResolvedValue([]);
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ExerciseProgressScreen />
    </SafeAreaProvider>,
  );
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });

  expect(mockGetExercises).not.toHaveBeenCalled();
  expect(mockGetExerciseProgress).not.toHaveBeenCalled();
  expect(allText(tree)).toContain(en.gymExerciseProgress.emptyTitle);
});
