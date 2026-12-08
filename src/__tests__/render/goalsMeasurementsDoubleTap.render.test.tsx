// Goals (src/app/profile/goals.tsx), the Add your measurements button shown when there are
// no measurements. Row 31 round 291: it pushed on every tap, so a double tap opened the
// measurements screen twice. It now pushes once per visit; the destination is unchanged.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';
import { router } from 'expo-router';

import GoalsScreen from '@/app/profile/goals';
import { useUserStore } from '@/lib/data/userStore';
import en from '@/lib/i18n/locales/en.json';
import { useSettingsStore } from '@/lib/settings/store';
import { act, buttonWithTitle, renderScreen } from './helpers';

// No goals row on the server.
jest.mock('@/lib/api', () => {
  const actual = jest.requireActual('@/lib/api');
  return {
    ...actual,
    api: { ...actual.api, goals: { get: jest.fn(() => Promise.reject(new actual.ApiError(404, 'no goals set'))) } },
  };
});

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

test('a double tap on Add your measurements opens the measurements screen once', async () => {
  useSettingsStore.getState().reset();
  useUserStore.getState().setProfile({ age: 0, heightCm: 0, weightKg: 0 });
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <GoalsScreen />
    </SafeAreaProvider>,
  );
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
  const add = buttonWithTitle(tree, en.goals.needsMeasurements.action);
  expect(add).toBeDefined();
  await act(async () => {
    add?.props.onPress();
    add?.props.onPress();
  });
  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith('/onboarding/measurements');
});
