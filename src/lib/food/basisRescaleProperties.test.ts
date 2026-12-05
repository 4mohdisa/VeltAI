// Row 31, round 1584: property tests on the per 100 g basis and the serving rescale of the food
// detail sheet (modelled in src/__tests__/helpers/servingRescale.ts). The kcal round trip, the
// same serving and the zero serving are pinned in detailSubject.property.test.ts and
// detailSubjectRescale.property.test.ts; these add the macro round trip and the drift of a
// moved row from the food's own per 100 g figures.
import type { DetailItem } from '@/lib/food/detailSubject';
import { pickFrom, type Pick } from '@/__tests__/helpers/seededPick';
import { GRAMS, rescale, roundTripLimit, seededRow } from '@/__tests__/helpers/servingRescale';
import { MACRO_PRECISION } from '@/lib/food/detailRescale';

const RUNS = 300;
const EPSILON = 1e-9;
const MACROS = ['protein', 'carbs', 'fat'] as const;

/** A food's per 100 g figures: a row logged at 100 g is its own basis. */
const per100Food = (pick: Pick): DetailItem => ({ ...seededRow(pick), quantityG: 100 });

describe('per 100 g basis and serving rescale, round 1584', () => {
  // Macros are kept to one decimal place, so each rounding is off by at most half of 0.1 g.
  it('moves each macro by at most (0.5 + 0.5 x original / new grams) / 10 g after a rescale and back', () => {
    const pick = pickFrom(1584);
    for (let i = 0; i < RUNS; i++) {
      const logged = seededRow(pick);
      const grams = pick(GRAMS);
      const back = rescale(rescale(logged, grams), logged.quantityG);
      const limit = roundTripLimit(logged.quantityG, grams) / MACRO_PRECISION + EPSILON;
      const within = MACROS.map((k) => Math.abs(back[k] - logged[k]) <= limit);
      expect({ logged, grams, within }).toEqual({ logged, grams, within: [true, true, true] });
    }
  });

  // Logging rounds once (at most half a unit off the food), and the move scales that by new /
  // logged grams and rounds again: at most 0.5 + 0.5 x new / logged grams kcal off the food, and
  // a tenth of that for each macro.
  it("keeps a moved row within 0.5 + 0.5 x (new / logged grams) kcal, and a tenth of that per macro, of the food's own figures", () => {
    const pick = pickFrom(1585);
    for (let i = 0; i < RUNS; i++) {
      const food = per100Food(pick);
      const logged = rescale(food, pick(GRAMS));
      const grams = pick(GRAMS);
      const moved = rescale(logged, grams);
      const limit = roundTripLimit(grams, logged.quantityG) + EPSILON;
      const off = (k: 'calories' | (typeof MACROS)[number]) => Math.abs(moved[k] - (food[k] * grams) / 100);
      const within = [off('calories') <= limit, ...MACROS.map((k) => off(k) <= limit / MACRO_PRECISION)];
      expect({ food, loggedG: logged.quantityG, grams, within }).toEqual({
        food,
        loggedG: logged.quantityG,
        grams,
        within: [true, true, true, true],
      });
    }
  });
});
