// Row 31, round 1420: property tests on entryLimitMessage (src/lib/food/entryLimits.ts),
// one total at a time against the shared bounds in backend/tests/fixtures/entry_limits.json,
// then whole entries with every total drawn from every class. 2,000 draws per seed.
import limits from '../../backend/tests/fixtures/entry_limits.json';
import { entryLimitMessage } from '@/lib/food/entryLimits';
import en from '@/lib/i18n/locales/en.json';
import { pickFrom, type Pick } from './helpers/seededPick';

const RUNS = 2000;
const BOUNDS = {
  calories: limits.calories,
  protein: limits.macro_g,
  carbs: limits.macro_g,
  fat: limits.macro_g,
  fibre: limits.macro_g,
  quantity: limits.grams,
} as const;
type Field = keyof typeof BOUNDS;
type Entry = Record<Field, number>;
const FIELDS = Object.keys(BOUNDS) as Field[];
const ZERO: Entry = { calories: 0, protein: 0, carbs: 0, fat: 0, fibre: 0, quantity: 0 };

/** 0 to 1 in 1,000 steps, so a draw lands anywhere from nothing to the bound itself. */
const SHARES = Array.from({ length: 1001 }, (_, i) => i / 1000);
const OVER_BY = [Number.EPSILON, 1e-9, 0.001, 0.01, 1, 1000, 1e6, Number.MAX_VALUE / 1e10];
const UNDER_BY = [Number.MIN_VALUE, 1e-9, 0.01, 1, 1e6, Number.MAX_VALUE / 1e10];

type Draw = (pick: Pick, bound: number) => number;
const within: Draw = (pick, bound) => pick([...SHARES.map((s) => s * bound), -0]);
const over: Draw = (pick, bound) => bound * (1 + Number.EPSILON) + pick(OVER_BY) * bound;
const negative: Draw = (pick) => -pick(UNDER_BY);
const notNumber: Draw = () => Number.NaN;

/** One total drawn from `draw`, every other total zero. */
const single = (pick: Pick, draw: Draw): Entry => {
  const field = pick(FIELDS);
  return { ...ZERO, [field]: draw(pick, BOUNDS[field]) };
};

const keyExists = (key: string) =>
  typeof key.split('.').reduce<unknown>((node, part) => (node as Record<string, unknown>)?.[part], en) === 'string';

describe.each([1420, 2420, 3420])('seed %i', (seed) => {
  test('a finite total at or under its bound is never refused', () => {
    const pick = pickFrom(seed);
    for (let i = 0; i < RUNS; i++) expect(entryLimitMessage(single(pick, within))).toBeNull();
  });

  test('a finite total over its bound is too large', () => {
    const pick = pickFrom(seed);
    for (let i = 0; i < RUNS; i++) expect(entryLimitMessage(single(pick, over))).toBe('labelScan.amountTooLarge');
  });

  test('a negative finite total is negative', () => {
    const pick = pickFrom(seed);
    for (let i = 0; i < RUNS; i++) expect(entryLimitMessage(single(pick, negative))).toBe('labelScan.amountNegative');
  });

  test('a total that is not a number is not a number, whatever the other totals are', () => {
    const pick = pickFrom(seed);
    for (let i = 0; i < RUNS; i++) {
      const entry = Object.fromEntries(FIELDS.map((f) => [f, pick([within, over, negative])(pick, BOUNDS[f])])) as Entry;
      expect(entryLimitMessage({ ...entry, [pick(FIELDS)]: Number.NaN })).toBe('labelScan.amountNotNumber');
    }
  });

  test('every result is null or a key with English text', () => {
    const pick = pickFrom(seed);
    for (let i = 0; i < RUNS; i++) {
      const entry = Object.fromEntries(FIELDS.map((f) => [f, pick([within, over, negative, notNumber])(pick, BOUNDS[f])])) as Entry;
      const key = entryLimitMessage(entry);
      if (key !== null) expect(keyExists(key)).toBe(true);
    }
  });
});
