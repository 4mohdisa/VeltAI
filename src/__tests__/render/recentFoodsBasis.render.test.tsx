// PHASE4_ROWS.md row 31, round 1586: the new recipe search lists the user's recent foods as per
// 100 g figures (useFoodSearch recents, src/lib/data/hooks.ts). A quick add logged with no weight
// has no per 100 g figure; it used to be listed with its total kcal as kcal per 100 g, so adding
// 250 g of an 80 kcal coffee added 200 kcal. It is now left out, as basisOf gives it no basis.
import type { FoodResult } from '@/lib/mock/data';
import { useFoodSearch } from '@/lib/data';
import { useFoodStore } from '@/lib/data/foodStore';
import { act, renderScreen, unmountAll } from './helpers';

let recents: FoodResult[] = [];
function Probe() {
  recents = useFoodSearch('').recents;
  return null;
}

beforeEach(() => {
  recents = [];
  const s = useFoodStore.getState();
  s.setDayMeals(s.selectedDate, [
    { id: 'm1', slot: 'Lunch', time: '12:30', method: 'manual', calories: 260, protein: 5, carbs: 56, fat: 1, items: [
      { id: 'it_rice', name: 'Rice', quantityG: 200, calories: 260, protein: 5, carbs: 56, fat: 1 },
    ] },
    { id: 'm2', slot: 'Snacks', time: '15:00', method: 'manual', calories: 80, protein: 0, carbs: 0, fat: 0, items: [
      { id: 'it_coffee', name: 'Coffee', quantityG: 0, calories: 80, protein: 0, carbs: 0, fat: 0 },
    ] },
  ]);
});
afterEach(unmountAll);

test('a recent food with no weight is not offered as a per 100 g food', () => {
  act(() => {
    renderScreen(<Probe />);
  });
  expect(recents.map((r) => r.name)).toEqual(['Rice']);
});

test('a recent food with a weight keeps its per 100 g figures', () => {
  act(() => {
    renderScreen(<Probe />);
  });
  expect(recents[0]).toEqual({ name: 'Rice', kcalPer100: 130, protein: 2.5, carbs: 28, fat: 0.5, fibre: undefined });
});
