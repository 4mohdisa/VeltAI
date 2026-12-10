// The Goals weight trend's points (src/lib/data/bodyWeightPoints.ts): logged weights
// merged with Apple Health body mass samples. Runs in Australia/Adelaide (UTC+10:30
// in December), where a UTC reading of a day is wrong.
import type { BodyWeight } from '@/lib/api';
import { bodyWeightPoints } from '@/lib/data/bodyWeightPoints';
import type { BodyMassSample } from '@/lib/health';

let n = 0;
const row = (date: string, weight: number, created_at: string, unit = 'kg'): BodyWeight => ({
  id: `w${++n}`, user_id: 'u1', date, weight, unit, notes: null, created_at,
});

test('no rows give no points', () => {
  expect(bodyWeightPoints([], 'kg')).toEqual([]);
});

test('points are sorted oldest to newest, whatever order the rows arrive in', () => {
  const rows = [
    row('2026-12-08', 82, '2026-12-07T21:00:00Z'),
    row('2026-11-30', 83, '2026-11-29T21:00:00Z'),
    row('2026-12-03', 82.5, '2026-12-02T21:00:00Z'),
  ];
  expect(bodyWeightPoints(rows, 'kg')).toEqual([
    { date: '2026-11-30', weight: 83, source: 'manual' },
    { date: '2026-12-03', weight: 82.5, source: 'manual' },
    { date: '2026-12-08', weight: 82, source: 'manual' },
  ]);
});

test('the latest entry of a day wins, in either row order', () => {
  const morning = row('2026-12-08', 82.6, '2026-12-07T21:00:00Z');
  const evening = row('2026-12-08', 81.9, '2026-12-08T08:00:00Z');
  expect(bodyWeightPoints([morning, evening], 'kg')).toEqual([{ date: '2026-12-08', weight: 81.9, source: 'manual' }]);
  expect(bodyWeightPoints([evening, morning], 'kg')).toEqual([{ date: '2026-12-08', weight: 81.9, source: 'manual' }]);
});

test('weights show in the unit asked for, to one decimal, whatever unit each was logged in', () => {
  const rows = [row('2026-12-07', 154.3, '2026-12-06T21:00:00Z', 'lb'), row('2026-12-08', 70, '2026-12-07T21:00:00Z')];
  expect(bodyWeightPoints(rows, 'kg')).toEqual([
    { date: '2026-12-07', weight: 70, source: 'manual' },
    { date: '2026-12-08', weight: 70, source: 'manual' },
  ]);
  expect(bodyWeightPoints(rows, 'lb')).toEqual([
    { date: '2026-12-07', weight: 154.3, source: 'manual' },
    { date: '2026-12-08', weight: 154.3, source: 'manual' },
  ]);
});

test('either side of midnight in Adelaide stays on the device day, though both fall on one UTC day', () => {
  const rows = [
    // 11:30 pm on 8 December in Adelaide.
    row('2026-12-08', 82, '2026-12-08T13:00:00Z'),
    // 12:30 am on 9 December in Adelaide, still 8 December in UTC.
    row('2026-12-09', 81.8, '2026-12-08T14:00:00Z'),
  ];
  expect(bodyWeightPoints(rows, 'kg')).toEqual([
    { date: '2026-12-08', weight: 82, source: 'manual' },
    { date: '2026-12-09', weight: 81.8, source: 'manual' },
  ]);
});

const sample = (at: string, kg: number): BodyMassSample => ({ at, kg });

test('no rows and no Health samples give no points', () => {
  expect(bodyWeightPoints([], 'kg', [])).toEqual([]);
});

test('Health samples alone are points, marked as from Health, in the unit asked for', () => {
  const samples = [sample('2026-12-07T21:00:00Z', 70), sample('2026-12-05T21:00:00Z', 70.44)];
  expect(bodyWeightPoints([], 'kg', samples)).toEqual([
    { date: '2026-12-06', weight: 70.4, source: 'health' },
    { date: '2026-12-08', weight: 70, source: 'health' },
  ]);
  expect(bodyWeightPoints([], 'lb', samples).map((p) => p.weight)).toEqual([155.3, 154.3]);
});

test('of several Health samples in one day the latest wins, in either order', () => {
  const morning = sample('2026-12-07T21:00:00Z', 82.6);
  const noon = sample('2026-12-08T01:30:00Z', 82.2);
  const evening = sample('2026-12-08T08:00:00Z', 81.9);
  const point = [{ date: '2026-12-08', weight: 81.9, source: 'health' }];
  expect(bodyWeightPoints([], 'kg', [morning, noon, evening])).toEqual(point);
  expect(bodyWeightPoints([], 'kg', [evening, morning, noon])).toEqual(point);
});

test('a logged weight wins over a Health sample of the same day, even an earlier one', () => {
  const logged = row('2026-12-08', 82, '2026-12-07T21:00:00Z');
  const later = sample('2026-12-08T08:00:00Z', 81.5);
  expect(bodyWeightPoints([logged], 'kg', [later])).toEqual([{ date: '2026-12-08', weight: 82, source: 'manual' }]);
});

test('logged weights and Health samples on different days merge, oldest first', () => {
  const rows = [row('2026-12-08', 82, '2026-12-07T21:00:00Z')];
  const samples = [sample('2026-12-08T22:00:00Z', 81.7), sample('2026-12-05T21:00:00Z', 82.4)];
  expect(bodyWeightPoints(rows, 'kg', samples)).toEqual([
    { date: '2026-12-06', weight: 82.4, source: 'health' },
    { date: '2026-12-08', weight: 82, source: 'manual' },
    { date: '2026-12-09', weight: 81.7, source: 'health' },
  ]);
});

test('Health samples either side of midnight in Adelaide fall on their device days, though both are one UTC day', () => {
  const samples = [
    // 11:30 pm on 8 December in Adelaide.
    sample('2026-12-08T13:00:00Z', 82),
    // 12:30 am on 9 December in Adelaide, still 8 December in UTC.
    sample('2026-12-08T14:00:00Z', 81.8),
  ];
  expect(bodyWeightPoints([], 'kg', samples)).toEqual([
    { date: '2026-12-08', weight: 82, source: 'health' },
    { date: '2026-12-09', weight: 81.8, source: 'health' },
  ]);
});

test('a logged weight just after midnight beats a Health sample taken that same device day', () => {
  // Logged at 12:30 am on 9 December in Adelaide; the sample is from 7 am that day.
  const logged = row('2026-12-09', 81.8, '2026-12-08T14:00:00Z');
  const samples = [sample('2026-12-08T20:30:00Z', 81.2), sample('2026-12-08T13:00:00Z', 82)];
  expect(bodyWeightPoints([logged], 'kg', samples)).toEqual([
    { date: '2026-12-08', weight: 82, source: 'health' },
    { date: '2026-12-09', weight: 81.8, source: 'manual' },
  ]);
});

test('a Health sample with an unreadable time is left out', () => {
  expect(bodyWeightPoints([], 'kg', [sample('not a date', 80)])).toEqual([]);
});

test.each([0, -80, Number.NaN, Number.POSITIVE_INFINITY, 29.9, 300.1])(
  'a Health sample of %p kg is not a body weight, so it is left out and never shown as 0',
  (kg) => {
    expect(bodyWeightPoints([], 'kg', [sample('2026-12-08T02:00:00Z', kg)])).toEqual([]);
  },
);

test('the band is read to one decimal, as a typed weight is: 29.96 kg and 300.04 kg stay', () => {
  const points = bodyWeightPoints([], 'kg', [sample('2026-12-07T02:00:00Z', 29.96), sample('2026-12-08T02:00:00Z', 300.04)]);
  expect(points.map((p) => p.weight)).toEqual([30, 300]);
});

test('a stored row outside the band is left out, and the Health sample of that day stands', () => {
  const rows = [row('2026-12-08', 0, '2026-12-08T03:00:00Z')];
  expect(bodyWeightPoints(rows, 'kg', [sample('2026-12-08T02:00:00Z', 82)])).toEqual([
    { date: '2026-12-08', weight: 82, source: 'health' },
  ]);
});
