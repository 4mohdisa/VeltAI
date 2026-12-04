// The streak freeze sheet's close (src/app/gym/freeze.tsx): back to the screen behind
// it, or to the Gym tab when it was opened with nothing behind it. Mounts the real
// sheet over the real store, with @/lib/api mocked as freezeRefused.render.test.tsx.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import FreezeScreen from '@/app/gym/freeze';
import { useGymStore } from '@/lib/data/gymStore';
import { act, findAll, renderScreen } from './helpers';

let mockCanGoBack = true;
jest.mock('@/lib/api', () => ({
  api: {
    gym: {
      listSessions: async () => [],
      streak: async () => ({
        current_streak: 3,
        longest_streak: 9,
        last_gym_date: null,
        freeze_used: false,
        last_freeze_date: null,
        total_days: 12,
      }),
      freeze: jest.fn(),
    },
  },
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), replace: jest.fn(), canGoBack: () => mockCanGoBack },
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

async function pressClose() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <FreezeScreen />
    </SafeAreaProvider>,
  );
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
  jest.clearAllMocks();
  const [sheet] = findAll(tree, (p) => typeof p.onClose === 'function');
  act(() => (sheet.props.onClose as () => void)());
}

beforeEach(() => {
  useGymStore.getState().reset();
});

test('close with nothing behind the sheet goes to the Gym tab', async () => {
  mockCanGoBack = false;
  await pressClose();
  expect(router.back).not.toHaveBeenCalled();
  expect(router.replace).toHaveBeenCalledWith('/(tabs)/gym');
});

test('close with a screen behind the sheet goes back to it', async () => {
  mockCanGoBack = true;
  await pressClose();
  expect(router.back).toHaveBeenCalledTimes(1);
  expect(router.replace).not.toHaveBeenCalled();
});
