// Row 31, round 1477: property tests on basisOf and presetsFor (src/lib/food/detailSubject.ts),
// which rescale every logged row and saved dish in the food detail sheet. The fixed examples
// live in foodMealMove.test.ts and fibrePipeline.test.ts; these run 200 seeded cases each.
import { basisOf, presetsFor, type DetailItem } from '@/lib/food/detailSubject';
import { pickFrom, type Pick } from './helpers/seededPick';

const RUNS = 200;
const WHOLE = [1, 2, 7, 30, 100, 150, 250, 999];
const FRACTIONS = [0, 0.1, 0.25, 0.5, 0.75, 0.999];
const SCALES = [0.001, 0.01, 0.1, 1, 10, 1000];
const EXTREMES = [Number.MIN_VALUE, 1e-9, 1e9, 1e15, 1e300];

const positive = (pick: Pick) => (pick(WHOLE) + pick(FRACTIONS)) * pick(SCALES);
const quantity = (pick: Pick) => pick([positive(pick), pick(EXTREMES), -positive(pick), 0, -0]);
const within = (got: number, want: number) => Math.abs(got - want) <= 1e-9 * Math.max(1, Math.abs(want));

describe('basisOf', () => {
  it('gives no basis for a logged quantity of 0 g or less', () => {
    const pick = pickFrom(1477);
    for (let i = 0; i < RUNS; i++) {
      const quantityG = pick([0, -0, -positive(pick)]);
      const item: DetailItem = { id: 'x', name: 'Food', quantityG, calories: positive(pick), protein: 1, carbs: 1, fat: 1 };
      expect({ quantityG, basis: basisOf(item) }).toEqual({ quantityG, basis: null });
    }
  });

  it('gives back the per 100 g figures a row was logged from', () => {
    const pick = pickFrom(1478);
    for (let i = 0; i < RUNS; i++) {
      const quantityG = positive(pick);
      const per100 = { calories: positive(pick), protein: positive(pick), carbs: positive(pick), fat: positive(pick) };
      const fibre = pick([undefined, positive(pick)]);
      const atServing = (v: number) => (v * quantityG) / 100;
      const basis = basisOf({
        id: 'x',
        name: 'Food',
        quantityG,
        calories: atServing(per100.calories),
        protein: atServing(per100.protein),
        carbs: atServing(per100.carbs),
        fat: atServing(per100.fat),
        ...(fibre != null ? { fibre: atServing(fibre) } : {}),
      });
      const checks = (Object.keys(per100) as (keyof typeof per100)[]).map((k) => within(basis?.[k] ?? NaN, per100[k]));
      expect({ quantityG, checks, fibreKept: fibre == null ? basis?.fibre === undefined : within(basis?.fibre ?? NaN, fibre) }).toEqual({
        quantityG,
        checks: [true, true, true, true],
        fibreKept: true,
      });
    }
  });
});

describe('presetsFor', () => {
  it('offers only finite chips above 0 g, sorted, with no repeats', () => {
    const pick = pickFrom(1479);
    for (let i = 0; i < RUNS; i++) {
      const grams = quantity(pick);
      const chips = presetsFor(grams);
      const sorted = chips.every((g, j) => j === 0 || g > chips[j - 1]);
      expect({ grams, finite: chips.every(Number.isFinite), positive: chips.every((g) => g > 0), sorted }).toEqual({
        grams,
        finite: true,
        positive: true,
        sorted: true,
      });
    }
  });

  // Pinned, not fixed: past about 9e307 g the doubled chip overflows to Infinity. No row
  // reaches it, since the entry limit caps a quantity at 20000 g; the property above stops
  // at 1e300 for that reason.
  it('overflows the doubled chip only at the top of the finite range', () => {
    expect(presetsFor(Number.MAX_VALUE)).toEqual([8.988465674311579e307, Number.MAX_VALUE, Infinity]);
  });

  // Design choice for Isa, not a bug: chips are whole grams, so a row logged at 37.5 g
  // offers 38 g as its "as logged" chip, and none starts selected.
  it('rounds the as logged chip to whole grams', () => {
    expect(presetsFor(37.5)).toEqual([19, 38, 56, 75]);
  });
});
