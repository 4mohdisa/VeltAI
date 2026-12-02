// Food detail item editor (src/app/food/detail.tsx), a logged row: values over the
// server's per-entry bound send no edit and say why, and the sheet stays open with
// the typed value; values exactly at the bound save as before. The real
// editFoodItem runs; only the PATCH and the toast are mocked.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import FoodDetailScreen from '@/app/food/detail';
import { useFoodStore } from '@/lib/data/foodStore';
import { openFoodDetail } from '@/lib/food/detailSubject';
import { __resetForTests } from '@/lib/offline/queue';
import en from '@/lib/i18n/locales/en.json';
import { act, allText, buttonWithTitle, findAll, renderScreen, tapHost } from './helpers';

let answerUpdate: (value: { version: string }) => void = () => {};
const mockUpdate = jest.fn();
jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  api: {
    ...jest.requireActual('@/lib/api').api,
    foodLogs: { update: (...args: unknown[]) => mockUpdate(...args) },
  },
}));

const mockShowToast = jest.fn();
jest.mock('@/components/display/toastStore', () => ({
  ...jest.requireActual('@/components/display/toastStore'),
  showToast: (...args: unknown[]) => mockShowToast(...args),
}));

const mockBack = jest.fn();
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: () => mockBack(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
  usePathname: () => '/food/detail',
  Href: {},
}));

const ID = '0a1b2c3d-0000-4000-8000-000000000001';
const item = { id: ID, name: 'Rice', quantityG: 200, calories: 400, protein: 8, carbs: 88, fat: 2, version: 'v1' };

// The pad reads the home-indicator inset, so the sheet needs the root SafeAreaProvider.
const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const flush = () => new Promise<void>((r) => setImmediate(r));

function saveWithCalories(calories: number) {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <FoodDetailScreen />
    </SafeAreaProvider>,
  );
  tapHost(tree, en.food.editValuesManually);
  tapHost(tree, en.food.tileEditLabel.replace('{{label}}', en.gymLog.celebration.calories));
  const pad = findAll(tree, (p) => p.label === en.food.padCalories && typeof p.onChange === 'function')[0];
  act(() => (pad.props.onChange as (text: string, value: number) => void)(String(calories), calories));
  act(() => (buttonWithTitle(tree, en.food.saveChanges)!.props.onPress as () => void)());
  return tree;
}

beforeEach(async () => {
  await __resetForTests();
  const s = useFoodStore.getState();
  s.reset();
  s.setDayMeals(s.selectedDate, [
    { id: 'm1', slot: 'Lunch', time: '12:30', method: 'manual', calories: 400, protein: 8, carbs: 88, fat: 2, items: [item] },
  ]);
  openFoodDetail({ mode: 'logged', item, slot: 'Lunch' });
  mockUpdate.mockReset().mockReturnValue(
    new Promise((resolve) => {
      answerUpdate = resolve;
    }),
  );
  mockShowToast.mockClear();
  mockBack.mockClear();
});

test('over the bound: no edit is sent, the reason is shown and the sheet keeps the value', async () => {
  const tree = saveWithCalories(20001);
  await act(flush);
  expect(mockUpdate).not.toHaveBeenCalled();
  expect(mockShowToast).toHaveBeenCalledWith({ message: en.labelScan.amountTooLarge, tone: 'error' });
  expect(mockBack).not.toHaveBeenCalled();
  expect(buttonWithTitle(tree, en.food.saveChanges)).toBeDefined();
  expect(allText(tree)).toContain('20,001');
  expect(useFoodStore.getState().meals[0].items[0].calories).toBe(400);
});

test('exactly at the bound: the edit is sent as before', async () => {
  saveWithCalories(20000);
  // The PATCH goes out once the queue copy of the edit is rebased.
  await act(flush);
  expect(mockUpdate).toHaveBeenCalledWith(ID, expect.objectContaining({ calories: 20000, version: 'v1' }));
  expect(mockShowToast).not.toHaveBeenCalledWith(expect.objectContaining({ message: en.labelScan.amountTooLarge }));
  await act(async () => answerUpdate({ version: 'v2' }));
});
