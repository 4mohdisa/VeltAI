// PHASE4_ROWS.md row 31, round 1399: the app's per-entry bounds match the server's,
// through the numbers both sides read from backend/tests/fixtures/entry_limits.json
// (the Go twin is backend/tests/food/entry_limits_fixture_test.go).
import limits from '../../backend/tests/fixtures/entry_limits.json';
import { ENTRY_LIMITS, overEntryLimit } from '@/lib/food/entryLimits';

const AT_MIN = { calories: limits.min, protein: limits.min, carbs: limits.min, fat: limits.min, fibre: limits.min, quantity: limits.min };

test('the app caps match the shared fixture', () => {
  expect(ENTRY_LIMITS).toEqual({ calories: limits.calories, macroG: limits.macro_g, quantity: limits.grams });
});

test.each(Object.keys(AT_MIN))('%s at the floor is within it, just under is refused', (field) => {
  expect(overEntryLimit(AT_MIN)).toBe(false);
  expect(overEntryLimit({ ...AT_MIN, [field]: limits.min - 0.01 })).toBe(true);
});
