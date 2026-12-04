// PHASE4_ROWS.md row 31, round 1393: seeded property tests on src/lib/units.ts starting from
// what a user types (lb to one decimal, whole feet and inches), where the other units property
// files start from kg and cm. LB_TO_KG (the server's factor, backend energy.LbToKg) is not the
// exact reciprocal of the display factor, about 8 parts in 10 million: a typed weight read back
// through either must still show what was typed. 2,000 values per property, the same every run.
import {
  cmToFeetInches,
  displayToKg,
  feetInchesToCm,
  INCH_TO_CM,
  kgToDisplay,
  LB_TO_KG,
} from '@/lib/units';
import { pickFrom } from './helpers/seededPick';

const SEED = 1393;
const RUNS = 2000;
const THOUSAND = Array.from({ length: 1000 }, (_, i) => i);
const pick = pickFrom(SEED);

/** Body weights in lb, to one decimal, from 0 to 1,500 lb. */
const typedLb = Array.from({ length: RUNS }, () => ((pick(THOUSAND) * 1000 + pick(THOUSAND)) % 15001) / 10);
/** Heights as whole feet and inches, from 0 ft 0 in to 9 ft 11 in. */
const typedFtIn = Array.from({ length: RUNS }, () => ({ feet: pick(THOUSAND) % 10, inches: pick(THOUSAND) % 12 }));

const totalInches = (cm: number) => {
  const { feet, inches } = cmToFeetInches(cm);
  return feet * 12 + inches;
};
/** The inputs a check turned down, so a failure names them. */
const failing = <T>(inputs: T[], holds: (input: T) => boolean) => inputs.filter((input) => !holds(input));

describe('lb to kg to lb', () => {
  test('shows exactly the weight typed, through the app factor', () => {
    expect(failing(typedLb, (lb) => kgToDisplay(displayToKg(lb, 'lb'), 'lb') === lb)).toEqual([]);
  });

  test("shows exactly the weight typed, through the server's factor", () => {
    expect(failing(typedLb, (lb) => kgToDisplay(lb * LB_TO_KG, 'lb') === lb)).toEqual([]);
  });

  test("the two factors' kg differ by far less than a display step", () => {
    const halfStepKg = displayToKg(0.05, 'lb');
    expect(failing(typedLb, (lb) => Math.abs(lb * LB_TO_KG - displayToKg(lb, 'lb')) < halfStepKg / 10)).toEqual([]);
  });
});

describe('ft and in to cm to ft and in', () => {
  test('shows exactly the height typed, through the app factor', () => {
    expect(
      failing(typedFtIn, ({ feet, inches }) => {
        const back = cmToFeetInches(feetInchesToCm(feet, inches));
        return back.feet === feet && back.inches === inches;
      }),
    ).toEqual([]);
  });

  test("shows exactly the height typed, through the server's factor", () => {
    expect(
      failing(typedFtIn, ({ feet, inches }) => totalInches((feet * 12 + inches) * INCH_TO_CM) === feet * 12 + inches),
    ).toEqual([]);
  });
});

describe('monotonic', () => {
  const lbAscending = [...new Set(typedLb)].sort((a, b) => a - b);
  const pairs = <T>(xs: T[]) => xs.slice(1).map((x, i) => [xs[i], x] as const);

  test('a heavier typed weight is stored heavier and never shows lighter', () => {
    expect(failing(pairs(lbAscending), ([a, b]) => displayToKg(a, 'lb') < displayToKg(b, 'lb'))).toEqual([]);
    const kgAscending = lbAscending.map((lb) => displayToKg(lb, 'lb'));
    expect(failing(pairs(kgAscending), ([a, b]) => kgToDisplay(a, 'lb') <= kgToDisplay(b, 'lb'))).toEqual([]);
  });

  test('a taller height never shows shorter', () => {
    const cmAscending = [...new Set(typedFtIn.map(({ feet, inches }) => feetInchesToCm(feet, inches)))].sort((a, b) => a - b);
    expect(failing(pairs(cmAscending), ([a, b]) => totalInches(a) <= totalInches(b))).toEqual([]);
  });
});

describe('zero and negative', () => {
  test('zero converts to zero both ways', () => {
    expect(displayToKg(0, 'lb')).toBe(0);
    expect(kgToDisplay(0, 'lb')).toBe(0);
    expect(feetInchesToCm(0, 0)).toBe(0);
    expect(cmToFeetInches(0)).toEqual({ feet: 0, inches: 0 });
  });

  test('a negative weight converts as the mirror of the positive one', () => {
    expect(failing(typedLb, (lb) => displayToKg(-lb, 'lb') === -displayToKg(lb, 'lb'))).toEqual([]);
    expect(failing(typedLb, (lb) => kgToDisplay(displayToKg(-lb, 'lb'), 'lb') === -lb)).toEqual([]);
  });

  test('a negative height converts to negative cm, the mirror of the positive one', () => {
    expect(failing(typedFtIn, ({ feet, inches }) => feetInchesToCm(-feet, -inches) === -feetInchesToCm(feet, inches))).toEqual([]);
  });
});
