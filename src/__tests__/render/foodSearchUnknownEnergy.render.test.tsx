// PHASE4_ROWS.md row 31: a Food tab search hit whose source has no energy figure. The API marks
// it missing, so the hit's per100 calories is null and its flat kcalPer100 reads 0. The row
// showed "0 kcal / 100g", a figure nobody measured, while the detail sheet for the same hit shows
// a dash. The row now shows the dash too. Mounts the real Food tab with the log and search mocked,
// as in foodSearchSlot.render.test.tsx.
import { TextInput } from 'react-native';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import FoodLogScreen from '@/app/(tabs)/food';
import type { FoodSearchHit } from '@/lib/data/mappers';
import en from '@/lib/i18n/locales/en.json';
import { act, findAll, renderScreen } from './helpers';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), setParams: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
  useFocusEffect: (cb: () => void) => jest.requireActual('react').useEffect(cb, [cb]),
}));
jest.mock('@/lib/design/reduceMotion', () => ({ useReduceMotion: jest.fn(() => true) }));
jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null, SkeletonList: () => null }));
const NO_ENERGY: FoodSearchHit = {
  name: 'Mystery tea',
  kcalPer100: 0,
  protein: 0,
  carbs: 0,
  fat: 0,
  per100: { calories: null, protein: null, carbs: null, fat: null },
};
jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  useFoodLog: () => ({ data: [], isLoading: false, error: null, refetch: jest.fn() }),
  useFoodSearch: () => ({ results: [NO_ENERGY], isLoading: false, error: null, refetch: jest.fn() }),
}));
jest.mock('@/lib/data/aiBrain', () => ({
  useInsights: () => ({ insights: [], anomalies: [], loading: false, isError: false, dismiss: jest.fn() }),
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

beforeEach(() => {
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn(() =>
    Promise.resolve({ ok: true, status: 200, json: async () => ({ data: [], error: null }) }),
  );
});

test('a search hit with no energy figure shows a dash per 100 g, not 0 kcal', async () => {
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

  const shows = (text: string) => findAll(tree, (p) => [p.children].flat().includes(text)).length > 0;
  expect(shows('Mystery tea')).toBe(true);
  expect(shows(en.foodLog.per100.replace('{{value}}', '–'))).toBe(true);
  expect(shows(en.foodLog.per100.replace('{{value}}', `0 ${en.dashboard.kcal}`))).toBe(false);
});
