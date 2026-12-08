// Gym streak detail (src/app/gym/streak.tsx), its two pushes. Row 31 round 290: the empty
// state's Log a gym session button and the freezes figure pushed on every tap, so a double
// tap opened the screen twice. Both now push once per visit.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import StreakDetailScreen from '@/app/gym/streak';
import en from '@/lib/i18n/locales/en.json';
import { act, buttonWithTitle, findAll, renderScreen } from './helpers';

const NEVER_TRAINED = { current: 0, longest: 0, totalGymDays: 0, freezesAvailable: 0 };
const mockGym = { streak: NEVER_TRAINED };
jest.mock('@/lib/data', () => ({
  useGym: () => ({ data: { streak: mockGym.streak }, isLoading: false, error: null, refetch: jest.fn() }),
}));

jest.mock('@/components/domain/StreakCounter', () => ({ StreakCounter: () => null }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

function render() {
  return renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <StreakDetailScreen />
    </SafeAreaProvider>,
  );
}

async function doubleTap(onPress: () => void) {
  await act(async () => {
    onPress();
    onPress();
  });
}

test('a double tap on Log a gym session opens the log once', async () => {
  mockGym.streak = NEVER_TRAINED;
  const logSession = buttonWithTitle(render(), en.addMenu.logGymSession);
  expect(logSession).toBeDefined();
  await doubleTap(() => logSession?.props.onPress());
  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith('/gym/log-session');
});

test('a double tap on the freezes figure opens the freeze sheet once', async () => {
  mockGym.streak = { current: 5, longest: 9, totalGymDays: 23, freezesAvailable: 1 };
  // The figure's own press handler: the outermost node labelled with the freezes count.
  const [freezes] = findAll(
    render(),
    (p) => p.accessibilityLabel === `${en.profile.freezes}, 1` && typeof p.onPress === 'function',
  );
  expect(freezes).toBeDefined();
  await doubleTap(() => freezes.props.onPress());
  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith('/gym/freeze');
});
