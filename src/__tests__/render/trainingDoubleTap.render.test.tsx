// Training detail (src/app/dashboard/training.tsx), the empty state's Log a gym session
// button. Row 31 round 288: it pushed on every tap, so a double tap opened the log twice.
// It now pushes once per visit.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import TrainingDetailScreen from '@/app/dashboard/training';
import en from '@/lib/i18n/locales/en.json';
import { act, buttonWithTitle, renderScreen } from './helpers';

// No sessions in the range, so the screen shows its empty state.
jest.mock('@/lib/api', () => ({
  api: {
    gym: { listSessions: jest.fn(async () => []) },
    energy: { getWeek: jest.fn(async () => ({ days: [] })) },
  },
}));

jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null, SkeletonCard: () => null }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

test('a double tap on Log a gym session opens the log once', async () => {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <TrainingDetailScreen />
    </SafeAreaProvider>,
  );
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
  const logSession = buttonWithTitle(tree, en.addMenu.logGymSession);
  expect(logSession).toBeDefined();
  await act(async () => {
    logSession?.props.onPress();
    logSession?.props.onPress();
  });
  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith('/gym/log-session');
});
