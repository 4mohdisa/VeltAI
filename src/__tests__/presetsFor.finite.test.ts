// presetsFor (src/lib/food/detailSubject.ts): past about 9e307 g the one and a half and
// double chips overflow to Infinity. Every chip offered must be a finite number of grams.
import { presetsFor } from '@/lib/food/detailSubject';

test.each([9e307, 1e308, Number.MAX_VALUE])('every chip for %p g is finite', (grams) => {
  const chips = presetsFor(grams);
  expect(chips.length).toBeGreaterThan(0);
  expect(chips.filter((g) => !Number.isFinite(g))).toEqual([]);
});
