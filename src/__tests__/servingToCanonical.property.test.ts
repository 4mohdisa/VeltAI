// Row 31, round 1475: property tests on servingToCanonical (src/lib/units.ts), which turns
// every label scan serving into the grams or ml that are stored. australianDefaults.test.ts
// has one fixed example per unit; this runs 600 seeded amounts over every spelling the
// function accepts, decorated with capitals, spaces and a trailing point. Pure logic.
import { servingToCanonical } from '@/lib/units';
import { pickFrom } from './helpers/seededPick';

const RUNS = 600;

/** Every accepted spelling, with the factor and unit the Australian measures give it. */
const UNITS: readonly (readonly [spelling: string, factor: number, unit: 'g' | 'ml'])[] = [
  ['cup', 250, 'ml'],
  ['cups', 250, 'ml'],
  ['tbsp', 20, 'ml'],
  ['tbs', 20, 'ml'],
  ['tablespoon', 20, 'ml'],
  ['tablespoons', 20, 'ml'],
  ['tsp', 5, 'ml'],
  ['teaspoon', 5, 'ml'],
  ['teaspoons', 5, 'ml'],
  ['ml', 1, 'ml'],
  ['l', 1000, 'ml'],
  ['litre', 1000, 'ml'],
  ['litres', 1000, 'ml'],
  ['kg', 1000, 'g'],
  ['g', 1, 'g'],
  ['', 1, 'g'],
  ['slice', 1, 'g'],
];

const WHOLE = [0, 1, 2, 3, 7, 12, 99, 250, 999];
const FRACTIONS = [0, 0.1, 0.25, 0.3, 0.5, 0.75, 0.999];
// The label scan field takes six characters and up to 20 servings, so about 2e7 at most;
// the larger scales check there is headroom well past that.
const SCALES = [1, 10, 1000, 1e6, 1e9, 1e15];
const DECORATIONS: readonly ((u: string) => string)[] = [(u) => u, (u) => u.toUpperCase(), (u) => ` ${u} `, (u) => `${u}.`];

function cases(seed: number) {
  const pick = pickFrom(seed);
  return Array.from({ length: RUNS }, () => {
    const [spelling, factor, unit] = pick(UNITS);
    return {
      amount: (pick(WHOLE) + pick(FRACTIONS)) * pick(SCALES),
      typed: pick(DECORATIONS)(spelling),
      factor,
      unit,
    };
  });
}

describe('servingToCanonical', () => {
  it('turns a non-negative amount into a finite, non-negative quantity in the unit its measure stores', () => {
    for (const { amount, typed, unit } of cases(1475)) {
      const out = servingToCanonical(amount, typed);
      expect({ amount, typed, unit: out.unit, ok: Number.isFinite(out.quantity) && out.quantity >= 0 }).toEqual({
        amount,
        typed,
        unit,
        ok: true,
      });
    }
  });

  it('gives zero for zero in every unit', () => {
    for (const [spelling, , unit] of UNITS) expect(servingToCanonical(0, spelling)).toEqual({ quantity: 0, unit });
  });

  it('doubles the quantity when the amount doubles', () => {
    for (const { amount, typed } of cases(1476)) {
      const once = servingToCanonical(amount, typed).quantity;
      expect({ amount, typed, twice: servingToCanonical(amount * 2, typed).quantity }).toEqual({
        amount,
        typed,
        twice: expect.closeTo(once * 2, 6) as number,
      });
    }
  });

  it('applies the Australian factor of each spelling, however it is typed', () => {
    for (const { amount, typed, factor, unit } of cases(1477)) {
      expect({ typed, out: servingToCanonical(amount, typed) }).toEqual({ typed, out: { quantity: amount * factor, unit } });
    }
  });

  it.each([
    [1, 'cup', 250, 'ml'],
    [1, 'tablespoon', 20, 'ml'],
    [1, 'teaspoon', 5, 'ml'],
    [1, 'litre', 1000, 'ml'],
    [1, 'kg', 1000, 'g'],
    [0.5, 'cups', 125, 'ml'],
    [1.25, 'L', 1250, 'ml'],
  ] as const)('reads %s %s as %s %s', (amount, typed, quantity, unit) => {
    expect(servingToCanonical(amount, typed)).toEqual({ quantity, unit });
  });
});
