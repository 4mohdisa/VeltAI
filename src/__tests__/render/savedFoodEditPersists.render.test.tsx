// PHASE4_ROWS.md row 31, round 1384: "Save changes" on a saved dish (src/app/food/detail.tsx)
// used to change only the copy on this device, so the next read of the saved foods brought
// the old dish back. It now reaches the server (PUT /api/food/saved/{id}) before the sheet
// closes, and a refusal leaves the dish as it was. fetch is mocked as the saved-food
// endpoints; the queue and the data layer are the real ones.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import FoodDetailScreen from '@/app/food/detail';
import { useToastStore } from '@/components/display/toastStore';
import { useFoodStore } from '@/lib/data/foodStore';
import { hydrateSavedFoods } from '@/lib/data/hooks';
import { openFoodDetail } from '@/lib/food/detailSubject';
import en from '@/lib/i18n/locales/en.json';
import { setQueueAccount, __resetForTests } from '@/lib/offline/queue';
import { act, buttonWithTitle, renderScreen } from './helpers';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
  usePathname: () => '/food/detail',
}));

const DISH_ID = '33333333-3333-4333-8333-333333333333';
const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

type Row = { id: string; food_name: string; calories: number; protein: number; carbs: number; fat: number; fibre: number; serving_size: number };
let server: Row;
let refuse: boolean;

beforeEach(async () => {
  await __resetForTests();
  await setQueueAccount('user-a');
  refuse = false;
  server = { id: DISH_ID, food_name: 'Oats', calories: 300, protein: 28, carbs: 40, fat: 8, fibre: 0, serving_size: 250 };
  useFoodStore.setState({ savedFoods: [{ id: DISH_ID, name: 'Oats', servingG: 250, calories: 300, protein: 28, carbs: 40, fat: 8 }] });
  useToastStore.getState().dismiss();
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn(async (url: string, init: RequestInit) => {
    const path = new URL(url).pathname;
    if (init.method === 'PUT' && path === `/api/food/saved/${DISH_ID}`) {
      if (refuse) return { ok: false, status: 422, json: async () => ({ data: null, error: { message: 'food_name is required' } }) };
      server = { ...server, ...JSON.parse(String(init.body)) };
      return { ok: true, status: 200, json: async () => ({ data: server, error: null }) };
    }
    return { ok: true, status: 200, json: async () => ({ data: [server], error: null }) };
  });
});

/** The dish's sheet with 320 kcal entered, then "Save changes". */
async function saveAt320() {
  openFoodDetail({ mode: 'saved', item: { id: DISH_ID, name: 'Oats', quantityG: 250, calories: 320, protein: 28, carbs: 40, fat: 8 } });
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <FoodDetailScreen />
    </SafeAreaProvider>,
  );
  await act(async () => {
    (buttonWithTitle(tree, en.food.saveChanges)!.props.onPress as () => void)();
    await new Promise((r) => setImmediate(r));
  });
}

const dishCalories = () => useFoodStore.getState().savedFoods.find((f) => f.id === DISH_ID)?.calories;

test("a saved dish's changes are still there after the saved foods are read again", async () => {
  await saveAt320();
  expect(dishCalories()).toBe(320);

  await act(() => hydrateSavedFoods());
  expect(dishCalories()).toBe(320);
});

test('a change the server refuses leaves the dish as it was and says so', async () => {
  refuse = true;
  await saveAt320();

  expect(dishCalories()).toBe(300);
  expect(useToastStore.getState().current?.message).toBe(en.preferences.food.saveFailed);
});
