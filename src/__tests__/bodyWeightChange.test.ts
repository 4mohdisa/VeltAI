// The Goals Your progress figure (src/lib/data/bodyWeightChange.ts): latest point
// minus first, over the points bodyWeightPoints makes. Dates count back from today.
import type { BodyWeight } from '@/lib/api';
import { bodyWeightChange } from '@/lib/data/bodyWeightChange';
import { bodyWeightPoints } from '@/lib/data/bodyWeightPoints';
import { addDays, fromIso, isoDate } from '@/lib/date/localDate';

const day = (ago: number) => addDays(isoDate(), -ago);
/** A weight logged at `hour` on that device day. */
const logged = (ago: number, weight: number, unit = 'kg', hour = 8): BodyWeight => {
  const at = fromIso(day(ago));
  at.setHours(hour);
  return { id: `w${ago}-${hour}`, user_id: 'u1', date: day(ago), weight, unit, notes: null, created_at: at.toISOString() };
};
/** A Health sample taken at `hour` on that device day. */
const sample = (ago: number, kg: number, hour = 8) => {
  const at = fromIso(day(ago));
  at.setHours(hour);
  return { at: at.toISOString(), kg };
};

test('no points and one point have no change', () => {
  expect(bodyWeightChange([])).toBeNull();
  expect(bodyWeightChange(bodyWeightPoints([logged(0, 82)], 'kg'))).toBeNull();
});

test('two entries on one day are one point, so there is no change', () => {
  expect(bodyWeightChange(bodyWeightPoints([logged(0, 82, 'kg', 7), logged(0, 81.5, 'kg', 19)], 'kg'))).toBeNull();
});

test('two points: latest minus first, negative for weight lost and positive for gained', () => {
  expect(bodyWeightChange(bodyWeightPoints([logged(7, 84.3), logged(0, 82)], 'kg'))).toBe(-2.3);
  expect(bodyWeightChange(bodyWeightPoints([logged(7, 82), logged(0, 84.3)], 'kg'))).toBe(2.3);
});

test('points between the first and the latest do not change the figure', () => {
  expect(bodyWeightChange(bodyWeightPoints([logged(9, 84), logged(5, 90), logged(2, 70), logged(0, 83)], 'kg'))).toBe(-1);
});

test('no movement is 0, never -0', () => {
  expect(Object.is(bodyWeightChange(bodyWeightPoints([logged(7, 82.04), logged(0, 82)], 'kg')), 0)).toBe(true);
});

test('the change is in the unit asked for, whatever unit each weight was logged in', () => {
  const rows = [logged(7, 84), logged(0, 180.8, 'lb')];
  expect(bodyWeightChange(bodyWeightPoints(rows, 'kg'))).toBe(-2);
  expect(bodyWeightChange(bodyWeightPoints(rows, 'lb'))).toBe(-4.4);
});

test('same day rule: a logged weight, not the later Health sample of that day, is the latest point', () => {
  const points = bodyWeightPoints([logged(7, 84), logged(0, 82, 'kg', 7)], 'kg', [sample(0, 80, 19)]);
  expect(bodyWeightChange(points)).toBe(-2);
});

test('same day rule: a Health sample is the first point on a day with no logged weight', () => {
  const points = bodyWeightPoints([logged(0, 82)], 'kg', [sample(7, 83.5, 6), sample(7, 84.5, 20)]);
  expect(bodyWeightChange(points)).toBe(-2.5);
});

test('day boundary: weigh-ins either side of midnight are two days, so there is a change', () => {
  // 11:30 pm yesterday and 12:30 am today on the device: one UTC day in Adelaide's summer.
  const lateYesterday = logged(1, 82.6, 'kg', 23);
  const earlyToday = logged(0, 82, 'kg', 0);
  expect(bodyWeightChange(bodyWeightPoints([earlyToday, lateYesterday], 'kg'))).toBe(-0.6);
});

test('day boundary: a Health sample just before midnight does not join the next day\'s logged weight', () => {
  const points = bodyWeightPoints([logged(0, 82, 'kg', 0)], 'kg', [sample(1, 83, 23)]);
  expect(bodyWeightChange(points)).toBe(-1);
});
