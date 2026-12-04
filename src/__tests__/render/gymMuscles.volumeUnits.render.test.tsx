// /gym/muscles volume follows the weight unit (bug 1298): the server's
// muscle_volume_map is in kg, so an lb user sees the lb equivalent.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import MuscleFocusScreen from '@/app/gym/muscles';
import { useGymPatterns } from '@/lib/data/gymSchedule';
import { useSettingsStore } from '@/lib/settings/store';
import { allText, renderScreen } from './helpers';

jest.mock('@/lib/data/gymSchedule', () => ({ useGymPatterns: jest.fn() }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const units = useSettingsStore.getState().units;

beforeEach(() => {
  (useGymPatterns as jest.Mock).mockReturnValue({
    patterns: { muscle_volume_map: { chest: 1000 } },
    loading: false,
  });
});

afterEach(() => useSettingsStore.setState({ units }));

const renderedText = () =>
  allText(
    renderScreen(
      <SafeAreaProvider initialMetrics={METRICS}>
        <MuscleFocusScreen />
      </SafeAreaProvider>,
    ),
  );

test.each([
  ['kg', '1.0k', '2.2k'],
  ['lb', '2.2k', '1.0k'],
] as const)('a 1000 kg total in %s shows %s', (weight, shown, other) => {
  useSettingsStore.setState({ units: { ...units, weight } });
  const text = renderedText();
  expect(text).toContain(shown);
  expect(text).not.toContain(other);
});
