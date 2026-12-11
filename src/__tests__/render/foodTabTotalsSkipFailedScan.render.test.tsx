// PHASE4_ROWS.md row 31, round 1632: the Food tab (src/app/(tabs)/food.tsx) sums its calories card
// and meal subtotals with countsInTotals, the store's rule. A failed scan stays in the list as a
// muted row and a ready one lives in the review card, but neither adds to the day. The failed row
// here carries figures on purpose: the server and the client zero one today, and the totals must
// not depend on that.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import FoodLogScreen from '@/app/(tabs)/food';
import type { StoredMeal } from '@/lib/data';
import { useFoodLog } from '@/lib/data';
import { act, findAll, renderScreen } from './helpers';

jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  useFoodLog: jest.fn(),
}));
jest.mock('@/lib/data/foodDays', () => ({
  ...jest.requireActual('@/lib/data/foodDays'),
  useLoggedDays: () => ({ data: new Set<string>(), isLoading: false, error: null, refetch: jest.fn() }),
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const LUNCH: StoredMeal = {
  id: 'm1',
  slot: 'Lunch',
  time: '12:30',
  method: 'photo',
  calories: 300,
  protein: 6,
  carbs: 66,
  fat: 1,
  items: [
    { id: 'it_rice', name: 'Rice', quantityG: 230, calories: 300, protein: 6, carbs: 66, fat: 1 },
    { id: 'it_pasta', name: 'Pasta', quantityG: 250, calories: 500, protein: 20, carbs: 90, fat: 8, status: 'failed' },
    { id: 'it_curry', name: 'Curry', quantityG: 300, calories: 400, protein: 25, carbs: 30, fat: 18, status: 'ready', scanSessionId: 's1' },
  ],
};

test('a failed scan stays in the list but adds nothing to the calories card or the meal subtotal', async () => {
  (useFoodLog as jest.Mock).mockReturnValue({ data: [LUNCH], isLoading: false, error: null, refetch: jest.fn() });
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <FoodLogScreen />
    </SafeAreaProvider>,
  );
  // The calories card's goals read settles inside act, not after the test.
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });

  expect(findAll(tree, (p) => p.children === 'Pasta').length).toBeGreaterThan(0);
  expect(findAll(tree, (p) => p.variant === 'statLarge')[0].props.children).toBe('300');
  const small = findAll(tree, (p) => p.variant === 'statSmall').map((n) => n.props.children);
  expect(small).toEqual(expect.arrayContaining(['300', '6g', '66g', '1g']));
  expect(small).not.toContain('800');
  expect(small).not.toContain('26g');
});
