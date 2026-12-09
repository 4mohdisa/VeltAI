// PHASE4_ROWS.md row 31, Goals screen (src/app/profile/goals.tsx). Choosing "Set my own"
// starts from the recommendation the screen was showing, the server's goals row, and
// "Reset to recommended" goes back to that same row. Before, both took targets
// derived from the store's seed profile, so the figure jumped to unrelated numbers.
// Round 369: targets the user set are kept through Recommended and back to Custom. Before,
// every switch to Custom put the recommendation over them.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import GoalsScreen from '@/app/profile/goals';
import en from '@/lib/i18n/locales/en.json';
import { useSettingsStore } from '@/lib/settings/store';
import { act, findAll, renderScreen } from './helpers';

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const SERVER_ROW = {
  calorie_target: 1850,
  protein_target: 140,
  carb_target: 180,
  fat_target: 62,
  fibre_target: 28,
  weight_goal: 'lose',
  activity_level: 'light',
};
const RECOMMENDED = { calories: 1850, protein: 140, carbs: 180, fat: 62, fibre: 28 };

beforeEach(() => {
  useSettingsStore.getState().reset();
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn(() =>
    Promise.resolve({ ok: true, status: 200, json: async () => ({ data: SERVER_ROW, error: null }) }),
  );
});

const flush = () =>
  act(async () => {
    await new Promise((r) => setImmediate(r));
  });

async function render() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <GoalsScreen />
    </SafeAreaProvider>,
  );
  await flush();
  return tree;
}

type Tree = Awaited<ReturnType<typeof render>>;

const calorieFigure = (tree: Tree) =>
  findAll(tree, (p) => typeof p.accessibilityLabel === 'string' && p.accessibilityLabel.startsWith(`${en.goals.dailyCalories},`))[0];

async function press(tree: Tree, label: string) {
  const target = findAll(tree, (p) => p.accessibilityLabel === label && typeof p.onPress === 'function')[0];
  await act(async () => {
    (target.props.onPress as () => void)();
  });
  await flush();
}

test('"Set my own" starts from the recommendation on screen', async () => {
  const tree = await render();
  expect(calorieFigure(tree).props.value).toBe('1850');

  await press(tree, en.goals.custom);

  expect(useSettingsStore.getState().goalMode).toBe('custom');
  expect(useSettingsStore.getState().customGoals).toEqual(RECOMMENDED);
  expect(calorieFigure(tree).props.value).toBe('1850');
});

test('"Reset to recommended" goes back to the recommendation on screen', async () => {
  const tree = await render();
  await press(tree, en.goals.custom);
  act(() => useSettingsStore.getState().setCustomGoals({ calories: 2500, protein: 200 }));

  await press(tree, en.goals.resetToRecommended);

  expect(useSettingsStore.getState().customGoals).toEqual(RECOMMENDED);
  expect(calorieFigure(tree).props.value).toBe('1850');
});

test('targets the user set are kept through Recommended and back to Custom', async () => {
  const tree = await render();
  await press(tree, en.goals.custom);
  act(() => useSettingsStore.getState().setCustomGoals({ calories: 2500, protein: 200 }));

  await press(tree, en.goals.recommended);
  expect(calorieFigure(tree).props.value).toBe('1850');
  await press(tree, en.goals.custom);

  // Was the recommendation again: 1,850 and 140 over the user's 2,500 and 200.
  expect(useSettingsStore.getState().customGoals).toEqual({ ...RECOMMENDED, calories: 2500, protein: 200 });
  expect(calorieFigure(tree).props.value).toBe('2500');
});

test('after "Reset to recommended", Custom starts from the recommendation again', async () => {
  const tree = await render();
  await press(tree, en.goals.custom);
  act(() => useSettingsStore.getState().setCustomGoals({ calories: 2500 }));
  await press(tree, en.goals.resetToRecommended);
  act(() => useSettingsStore.getState().setServerGoals({ ...RECOMMENDED, calories: 1900 }));

  await press(tree, en.goals.recommended);
  await press(tree, en.goals.custom);

  expect(useSettingsStore.getState().customGoals.calories).toBe(1900);
});
