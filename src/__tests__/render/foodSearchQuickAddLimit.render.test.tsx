// Row 31, round 1421: the Food tab's one-tap "+" on a search result logged it with no
// per-entry check. Search figures come unclamped from Open Food Facts and USDA, so a
// crowd-sourced row of 25,000 kcal or a negative macro went to the server, which refuses
// it, while offline it showed in the day until then. The detail sheet checked; the "+" did not.
import { TextInput } from 'react-native';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';
import { useLocalSearchParams } from 'expo-router';

import FoodLogScreen from '@/app/(tabs)/food';
import { useToastStore } from '@/components/display/toastStore';
import { logMeal } from '@/lib/data';
import { useFoodStore } from '@/lib/data/foodStore';
import type { FoodSearchHit } from '@/lib/data/mappers';
import i18n from '@/lib/i18n';
import en from '@/lib/i18n/locales/en.json';
import { mealSlotName } from '@/lib/mealSlotName';
import { act, findAll, renderScreen } from './helpers';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), setParams: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: jest.fn(() => ({ slot: 'Dinner' })),
  useFocusEffect: (cb: () => void) => jest.requireActual('react').useEffect(cb, [cb]),
}));
jest.mock('@/lib/design/reduceMotion', () => ({ useReduceMotion: jest.fn(() => true) }));
jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null, SkeletonList: () => null }));
const OATS: FoodSearchHit = { name: 'Rolled oats', kcalPer100: 380, protein: 13, carbs: 60, fat: 7 };
let mockHit = OATS;
jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  useFoodLog: () => ({ data: [], isLoading: false, error: null, refetch: jest.fn() }),
  useFoodSearch: () => ({ results: [mockHit], isLoading: false, error: null, refetch: jest.fn() }),
  logMeal: jest.fn(),
}));
jest.mock('@/lib/data/aiBrain', () => ({
  useInsights: () => ({ insights: [], anomalies: [], loading: false, isError: false, dismiss: jest.fn() }),
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useLocalSearchParams).mockReturnValue({ slot: 'Dinner' });
  useFoodStore.getState().reset();
  useToastStore.getState().dismiss();
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn(() =>
    Promise.resolve({ ok: true, status: 200, json: async () => ({ data: [], error: null }) }),
  );
});

/** Searches the Food tab for `hit` and taps its one-tap "+". */
async function addHit(hit: FoodSearchHit) {
  mockHit = hit;
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <FoodLogScreen />
    </SafeAreaProvider>,
  );
  const field = tree.root.findAll((n) => n.type === TextInput && n.props.placeholder === en.foodLog.searchPlaceholder)[0];
  await act(async () => {
    field.props.onChangeText('oats');
    await new Promise((r) => setImmediate(r));
  });
  const label = i18n.t('foodLog.addToMeal', { slot: mealSlotName(i18n.t, 'Dinner') });
  const plus = findAll(tree, (p) => p.accessibilityLabel === label && typeof p.onPress === 'function')[0];
  act(() => (plus.props.onPress as () => void)());
}

const toast = () => useToastStore.getState().current?.message;

test.each<[string, FoodSearchHit, string]>([
  ['over the bound', { ...OATS, kcalPer100: 25000 }, en.labelScan.amountTooLarge],
  ['negative', { ...OATS, protein: -1 }, en.labelScan.amountNegative],
])('a search result %s is not logged, and the toast says why', async (_name, hit, message) => {
  await addHit(hit);
  expect(logMeal).not.toHaveBeenCalled();
  expect(toast()).toBe(message);
});

test('a search result within the bound is still logged', async () => {
  await addHit(OATS);
  expect(logMeal).toHaveBeenCalledTimes(1);
});
