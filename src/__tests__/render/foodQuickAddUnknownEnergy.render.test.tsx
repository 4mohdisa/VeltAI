// PHASE4_ROWS.md row 31, round 426: the Food tab's one-tap "+" on a search hit whose source has
// no energy figure. The API marks it missing, so per100 calories is null and the flat kcalPer100
// reads 0, and the "+" logged Math.round(0): 0 kcal nobody measured. It now logs nothing and the
// toast says why, as the detail sheet does; a known figure logs as before. Row 42 step 2: the same
// for an unknown protein, carbs or fat, which logged as 0 g. Same setup as
// foodSearchQuickAddLimit.render.test.tsx. All figures are made up.
import { TextInput } from 'react-native';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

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
  useLocalSearchParams: () => ({ slot: 'Dinner' }),
  useFocusEffect: (cb: () => void) => jest.requireActual('react').useEffect(cb, [cb]),
}));
jest.mock('@/lib/design/reduceMotion', () => ({ useReduceMotion: jest.fn(() => true) }));
jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null, SkeletonList: () => null }));
const TEA: FoodSearchHit = { name: 'Green tea', kcalPer100: 1.4, protein: 0, carbs: 0.2, fat: 0 };
const NO_ENERGY: FoodSearchHit = {
  name: 'Mystery tea',
  kcalPer100: 0,
  protein: 0,
  carbs: 0,
  fat: 0,
  per100: { calories: null, protein: null, carbs: null, fat: null },
};
/** An API hit with every figure known; each macro test drops one to unknown. */
const KNOWN_PER100 = { calories: 412.6, protein: 21.04, carbs: 48.96, fat: 13.35 };
const KNOWN_API: FoodSearchHit = { name: 'Test bar', kcalPer100: 412.6, protein: 21.04, carbs: 48.96, fat: 13.35, per100: KNOWN_PER100 };
let mockHit = TEA;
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
    field.props.onChangeText('tea');
    await new Promise((r) => setImmediate(r));
  });
  const label = i18n.t('foodLog.addToMeal', { slot: mealSlotName(i18n.t, 'Dinner') });
  const plus = findAll(tree, (p) => p.accessibilityLabel === label && typeof p.onPress === 'function')[0];
  act(() => (plus.props.onPress as () => void)());
}

const toast = () => useToastStore.getState().current?.message;

test('unknown energy: the "+" logs nothing and the toast says why', async () => {
  await addHit(NO_ENERGY);
  expect(logMeal).not.toHaveBeenCalled();
  expect(toast()).toBe(en.food.energyUnknownHint);
});

test('known energy: the "+" logs the rounded kcal', async () => {
  await addHit(TEA);
  expect(logMeal).toHaveBeenCalledWith('Dinner', expect.objectContaining({ name: 'Green tea', calories: 1 }), 'manual');
});

test.each(['protein', 'carbs', 'fat'] as const)('unknown %s: the "+" logs nothing and the toast says why', async (macro) => {
  await addHit({ ...KNOWN_API, [macro]: 0, per100: { ...KNOWN_PER100, [macro]: null } });
  expect(logMeal).not.toHaveBeenCalled();
  expect(toast()).toBe(en.food.macrosUnknownHint);
});

test('all four known: the "+" logs them rounded as before', async () => {
  await addHit(KNOWN_API);
  expect(logMeal).toHaveBeenCalledWith(
    'Dinner',
    expect.objectContaining({ name: 'Test bar', quantityG: 100, calories: 413, protein: 21, carbs: 49, fat: 13.4 }),
    'manual',
  );
});
