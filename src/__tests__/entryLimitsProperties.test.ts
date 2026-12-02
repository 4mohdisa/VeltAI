// PHASE4_ROWS.md row 31, hunt round 953: property tests on the per-entry bound
// (src/lib/food/entryLimits.ts) that the food detail sheet, quick add, custom food,
// label scan, saved meals, recipes and scans all check before a log is sent.
// 2,000 seeded entries per seed, each total drawn around its bound.
import { ENTRY_LIMITS, overEntryLimit } from '@/lib/food/entryLimits';
import { pickFrom, type Pick } from './helpers/seededPick';

const RUNS = 2000;
/** Fractions of a bound: zero, everyday sizes, just under, at, just over and far over. */
const SHARES = [0, 0.001, 0.05, 0.5, 0.9999, 1, 1.00005, 1.5, 10] as const;
const MACROS = ['protein', 'carbs', 'fat', 'fibre'] as const;

type Entry = { calories: number; protein: number; carbs: number; fat: number; fibre?: number; quantity?: number };
type Field = keyof Entry;

const boundOf = (field: Field) =>
  field === 'calories' ? ENTRY_LIMITS.calories : field === 'quantity' ? ENTRY_LIMITS.quantity : ENTRY_LIMITS.macroG;

const near = (pick: Pick, field: Field) => Math.round(pick(SHARES) * boundOf(field) * 100) / 100;

function entries(seed: number): Entry[] {
  const pick = pickFrom(seed);
  return Array.from({ length: RUNS }, () => ({
    calories: near(pick, 'calories'),
    protein: near(pick, 'protein'),
    carbs: near(pick, 'carbs'),
    fat: near(pick, 'fat'),
    // Fibre and quantity are optional on some callers' entries.
    ...(pick([true, false]) ? { fibre: near(pick, 'fibre') } : {}),
    ...(pick([true, false]) ? { quantity: near(pick, 'quantity') } : {}),
  }));
}

const FIELDS: Field[] = ['calories', ...MACROS, 'quantity'];
const overFields = (e: Entry) => FIELDS.filter((f) => (e[f] ?? 0) > boundOf(f));

describe.each([953, 1953, 2953])('seed %i', (seed) => {
  const all = entries(seed);

  test('the seed reaches entries within and over the bound', () => {
    expect(all.some((e) => overEntryLimit(e))).toBe(true);
    expect(all.some((e) => !overEntryLimit(e))).toBe(true);
  });

  test('an entry is over exactly when one of its totals is past its bound', () => {
    for (const e of all) expect(overEntryLimit(e)).toBe(overFields(e).length > 0);
  });

  test('raising any one total never brings an entry back within the bound', () => {
    for (const e of all.filter((x) => overEntryLimit(x))) {
      for (const f of FIELDS) expect(overEntryLimit({ ...e, [f]: (e[f] ?? 0) + 1 })).toBe(true);
    }
  });

  test('an absent fibre or quantity counts as none', () => {
    for (const { fibre: _fibre, quantity: _quantity, ...rest } of all) {
      expect(overEntryLimit(rest)).toBe(overEntryLimit({ ...rest, fibre: 0, quantity: 0 }));
    }
  });
});

test.each(FIELDS)('%s exactly at its bound is within it, one past is over', (field) => {
  const zero: Entry = { calories: 0, protein: 0, carbs: 0, fat: 0 };
  expect(overEntryLimit({ ...zero, [field]: boundOf(field) })).toBe(false);
  expect(overEntryLimit({ ...zero, [field]: boundOf(field) + 0.01 })).toBe(true);
});

// Round 955: a total that is not a number (a missing server figure, scaled) is refused
// like one past its bound, so it never reaches the server or the day.
test.each(FIELDS)('%s: a total that is not a finite number is over, a normal one is judged by its bound', (field) => {
  const zero: Entry = { calories: 0, protein: 0, carbs: 0, fat: 0 };
  const cases: [number, boolean][] = [
    [NaN, true],
    [Infinity, true],
    [-Infinity, true],
    [boundOf(field) - 0.01, false],
    [boundOf(field) + 0.01, true],
  ];
  for (const [total, isOver] of cases) expect(overEntryLimit({ ...zero, [field]: total })).toBe(isOver);
});
