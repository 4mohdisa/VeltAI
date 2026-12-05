// Row 31, round 1581: more property tests on the food detail sheet's serving rescale, modelled in
// src/__tests__/helpers/servingRescale.ts on the real rescaleServing and roundFigure
// (src/lib/food/detailRescale.ts). 200 seeded cases each, fixed seeds.
import { basisOf } from '@/lib/food/detailSubject';
import { pickFrom } from '@/__tests__/helpers/seededPick';
import { GRAMS, rescale, roundTripLimit, seededRow } from '@/__tests__/helpers/servingRescale';

const RUNS = 200;
const EPSILON = 1e-9;

describe('serving rescale, round 1581', () => {
  it('keeps kcal within 0.5 + 0.5 x (original / new grams) after a rescale and back', () => {
    const pick = pickFrom(1581);
    for (let i = 0; i < RUNS; i++) {
      const item = seededRow(pick);
      const grams = pick(GRAMS);
      const drift = Math.abs(rescale(rescale(item, grams), item.quantityG).calories - item.calories);
      expect({ item, grams, within: drift <= roundTripLimit(item.quantityG, grams) + EPSILON }).toEqual({ item, grams, within: true });
    }
  });

  it('lands one rescale within 0.5 kcal of the exact share of the logged kcal', () => {
    const pick = pickFrom(1582);
    for (let i = 0; i < RUNS; i++) {
      const item = seededRow(pick);
      const grams = pick(GRAMS);
      const exact = (item.calories * grams) / item.quantityG;
      const off = Math.abs(rescale(item, grams).calories - exact);
      expect({ item, grams, within: off <= 0.5 + EPSILON }).toEqual({ item, grams, within: true });
    }
  });

  it('never gives a negative macro, there or back', () => {
    const pick = pickFrom(1583);
    for (let i = 0; i < RUNS; i++) {
      const item = seededRow(pick);
      const grams = pick(GRAMS);
      const there = rescale(item, grams);
      const back = rescale(there, item.quantityG);
      const macros = [there, back].flatMap((r) => [r.protein, r.carbs, r.fat]);
      expect({ item, grams, ok: macros.every((v) => v >= 0) }).toEqual({ item, grams, ok: true });
    }
  });

  it('makes every figure zero at a zero serving', () => {
    const pick = pickFrom(1584);
    for (let i = 0; i < RUNS; i++) {
      const item = seededRow(pick);
      const { quantityG, calories, protein, carbs, fat } = rescale(item, 0);
      expect({ item, figures: [quantityG, calories, protein, carbs, fat] }).toEqual({ item, figures: [0, 0, 0, 0, 0] });
    }
  });

  it('gives a zero gram row no basis, so a serving change cannot rescale it', () => {
    const pick = pickFrom(1585);
    for (let i = 0; i < RUNS; i++) {
      const item = { ...seededRow(pick), quantityG: 0 };
      expect({ item, basis: basisOf(item) }).toEqual({ item, basis: null });
    }
  });
});
