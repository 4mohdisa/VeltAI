// Row 39: the body progress numbers (src/lib/body/progress.ts). weightEnds reads the
// trend bodyWeightPoints makes from logged weights and Apple Health samples;
// bodyProgressInputs turns weights and the profile into body fat and muscle, 0 to 1.
// Runs in Australia/Adelaide (UTC+10:30 in December).
import type { BodyWeight } from '@/lib/api';
import { bodyProgressInputs, weightEnds, type BodyProgressInput } from '@/lib/body/progress';
import { bodyWeightPoints } from '@/lib/data/bodyWeightPoints';

let n = 0;
const logged = (date: string, weight: number, created_at: string): BodyWeight => ({
  id: `w${++n}`, user_id: 'u1', date, weight, unit: 'kg', notes: null, created_at,
});
const sample = (at: string, kg: number) => ({ at, kg });
const ends = (rows: BodyWeight[], samples: { at: string; kg: number }[] = []) => weightEnds(bodyWeightPoints(rows, 'kg', samples));

describe('weightEnds', () => {
  test('no entries have no start and no latest', () => {
    expect(ends([])).toBeNull();
  });

  test('one point is both the start and the latest', () => {
    expect(ends([logged('2026-12-08', 82, '2026-12-07T21:00:00Z')])).toEqual({ start: 82, latest: 82 });
  });

  test('of two entries on the same day the latest wins', () => {
    const rows = [
      logged('2026-12-01', 84, '2026-11-30T21:00:00Z'),
      logged('2026-12-08', 81.9, '2026-12-08T08:00:00Z'),
      logged('2026-12-08', 82.6, '2026-12-07T21:00:00Z'),
    ];
    expect(ends(rows)).toEqual({ start: 84, latest: 81.9 });
  });

  test('a logged weight wins over a Health sample of the same day, even a later one', () => {
    const rows = [logged('2026-12-01', 84, '2026-11-30T21:00:00Z'), logged('2026-12-08', 82, '2026-12-07T21:00:00Z')];
    expect(ends(rows, [sample('2026-12-08T08:00:00Z', 80), sample('2026-12-01T08:00:00Z', 90)])).toEqual({ start: 84, latest: 82 });
  });

  test('a Health sample is the start or the latest on a day with no logged weight', () => {
    const rows = [logged('2026-12-05', 83, '2026-12-04T21:00:00Z')];
    expect(ends(rows, [sample('2026-11-30T21:00:00Z', 84.5), sample('2026-12-07T21:00:00Z', 82.2)])).toEqual({ start: 84.5, latest: 82.2 });
  });

  test('day boundary in Adelaide: 12:30 am on the 9th is the latest day, though it is still the 8th in UTC', () => {
    const samples = [
      // 11:30 pm on 8 December in Adelaide.
      sample('2026-12-08T13:00:00Z', 82),
      // 12:30 am on 9 December in Adelaide.
      sample('2026-12-08T14:00:00Z', 81.8),
    ];
    expect(bodyWeightPoints([], 'kg', samples).map((p) => p.date)).toEqual(['2026-12-08', '2026-12-09']);
    expect(ends([], samples)).toEqual({ start: 82, latest: 81.8 });
    // A weight logged at 12:30 am on the 9th beats that day's sample and leaves the 8th alone.
    expect(ends([logged('2026-12-09', 81.5, '2026-12-08T14:00:00Z')], samples)).toEqual({ start: 82, latest: 81.5 });
  });
});

describe('bodyProgressInputs', () => {
  const base: BodyProgressInput = {
    startWeightKg: 90,
    latestWeightKg: 84,
    targetWeightKg: 78,
    sex: 'male',
    heightCm: 180,
    age: 30,
    bodyType: 'average',
    trainingVolume: 0,
  };
  const shapes = (patch: Partial<BodyProgressInput> = {}) => bodyProgressInputs({ ...base, ...patch })!;

  test('body fat follows the Deurenberg estimate, scaled so 5 percent is 0 and 45 percent is 1', () => {
    // BMI 90 / 1.8^2 = 27.78; 1.2 x 27.78 + 0.23 x 30 - 10.8 - 5.4 = 24.03 percent; (24.03 - 5) / 40.
    expect(shapes().start.bodyFat).toBeCloseTo(0.4758, 3);
  });

  test('losing weight lowers body fat from start to latest to target', () => {
    const { start, latest, target } = shapes();
    expect(latest.bodyFat).toBeLessThan(start.bodyFat);
    expect(target!.bodyFat).toBeLessThan(latest.bodyFat);
  });

  test('no weigh-in and no training: the latest figure is the start figure', () => {
    const { start, latest } = shapes({ latestWeightKg: null });
    expect(latest).toEqual(start);
  });

  test('no target weight gives no target figure', () => {
    expect(shapes({ targetWeightKg: null }).target).toBeNull();
  });

  test.each([{ startWeightKg: null }, { heightCm: null }, { age: null }, { heightCm: 0 }, { startWeightKg: Number.NaN }])(
    'without a usable start weight, height or age there is nothing to draw from: %p',
    (patch) => {
      expect(bodyProgressInputs({ ...base, ...patch })).toBeNull();
    },
  );

  test('a female body reads higher than a male one, and other or unknown sits halfway', () => {
    const fat = (sex: BodyProgressInput['sex']) => shapes({ sex }).start.bodyFat;
    expect(fat('female')).toBeGreaterThan(fat('male'));
    expect(fat('other')).toBeCloseTo((fat('male') + fat('female')) / 2, 10);
    expect(fat(null)).toBe(fat('other'));
  });

  test('the body type moves body fat: muscular reads leaner and skinny fat fatter than average at the same weight', () => {
    const fat = (bodyType: BodyProgressInput['bodyType']) => shapes({ bodyType }).start.bodyFat;
    expect(fat('muscular')).toBeLessThan(fat('average'));
    expect(fat('skinny_fat')).toBeGreaterThan(fat('average'));
    expect(fat(null)).toBe(fat('average'));
  });

  test('muscle is the body type\'s own at the start, and training lifts the latest and target figures', () => {
    const rested = shapes({ bodyType: 'skinny' });
    expect(rested.start.muscle).toBe(0.2);
    expect(rested.latest.muscle).toBe(0.2);
    const training = shapes({ bodyType: 'skinny', trainingVolume: 1 });
    expect(training.start.muscle).toBe(0.2);
    expect(training.latest.muscle).toBeCloseTo(0.4, 10);
    expect(training.target!.muscle).toBe(training.latest.muscle);
    expect(shapes({ bodyType: 'skinny', trainingVolume: 0.5 }).latest.muscle).toBeCloseTo(0.3, 10);
  });

  test('every value is clamped 0 to 1, whatever the weights and training volume', () => {
    const heavy = shapes({ startWeightKg: 300, latestWeightKg: 300, targetWeightKg: 300, age: 90, sex: 'female', bodyType: 'overweight' });
    expect(heavy.start.bodyFat).toBe(1);
    const light = shapes({ startWeightKg: 30, latestWeightKg: 30, targetWeightKg: 30, age: 13, bodyType: 'muscular' });
    expect(light.latest.bodyFat).toBe(0);
    expect(shapes({ bodyType: 'muscular', trainingVolume: 50 }).latest.muscle).toBe(1);
    expect(shapes({ bodyType: 'skinny', trainingVolume: -3 }).latest.muscle).toBe(0.2);
    expect(shapes({ bodyType: 'skinny', trainingVolume: Number.NaN }).latest.muscle).toBe(0.2);
  });
});
