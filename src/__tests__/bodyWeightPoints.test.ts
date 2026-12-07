// The Goals weight trend's points (src/lib/data/bodyWeightPoints.ts). Runs in
// Australia/Adelaide (UTC+10:30 in December), where a UTC reading of a day is wrong.
import type { BodyWeight } from '@/lib/api';
import { bodyWeightPoints } from '@/lib/data/bodyWeightPoints';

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
    { date: '2026-11-30', weight: 83 },
    { date: '2026-12-03', weight: 82.5 },
    { date: '2026-12-08', weight: 82 },
  ]);
});

test('the latest entry of a day wins, in either row order', () => {
  const morning = row('2026-12-08', 82.6, '2026-12-07T21:00:00Z');
  const evening = row('2026-12-08', 81.9, '2026-12-08T08:00:00Z');
  expect(bodyWeightPoints([morning, evening], 'kg')).toEqual([{ date: '2026-12-08', weight: 81.9 }]);
  expect(bodyWeightPoints([evening, morning], 'kg')).toEqual([{ date: '2026-12-08', weight: 81.9 }]);
});

test('weights show in the unit asked for, to one decimal, whatever unit each was logged in', () => {
  const rows = [row('2026-12-07', 154.3, '2026-12-06T21:00:00Z', 'lb'), row('2026-12-08', 70, '2026-12-07T21:00:00Z')];
  expect(bodyWeightPoints(rows, 'kg')).toEqual([
    { date: '2026-12-07', weight: 70 },
    { date: '2026-12-08', weight: 70 },
  ]);
  expect(bodyWeightPoints(rows, 'lb')).toEqual([
    { date: '2026-12-07', weight: 154.3 },
    { date: '2026-12-08', weight: 154.3 },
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
    { date: '2026-12-08', weight: 82 },
    { date: '2026-12-09', weight: 81.8 },
  ]);
});
