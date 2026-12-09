/// <reference types="jest" />
/// <reference types="node" />
// PHASE4_ROWS.md row 39: the weigh-in data layer (src/lib/data/weighIns.ts). A saved
// weigh-in goes to api.bodyWeight as typed; a read row comes back in kg, owned by the
// user the server named. A failed save rejects, so the screen can show its error and Retry.
import { readFileSync } from 'fs';
import { join } from 'path';

import type { BodyWeight } from '@/lib/api';
import { saveWeighIn, toWeighIn } from '@/lib/data/weighIns';

const mockCreate = jest.fn();

jest.mock('@/lib/api', () => ({
  api: { bodyWeight: { create: (...args: unknown[]) => mockCreate(...args) } },
}));

const row = (over: Partial<BodyWeight> = {}): BodyWeight => ({
  id: 'w1', user_id: 'u1', date: '2026-12-10', weight: 80, unit: 'kg', notes: null, created_at: '2026-12-10T01:00:00Z', ...over,
});

beforeEach(() => mockCreate.mockReset());

test('a kg row reads as it is, with its owner, day and note', () => {
  expect(toWeighIn(row({ notes: 'morning' }))).toEqual({ id: 'w1', ownerId: 'u1', date: '2026-12-10', weightKg: 80, note: 'morning' });
});

test('a lb row reads in kg', () => {
  expect(toWeighIn(row({ weight: 200, unit: 'lb' })).weightKg).toBeCloseTo(90.7, 1);
});

test('a date with a time reads as its calendar day', () => {
  expect(toWeighIn(row({ date: '2026-12-10T00:00:00Z' })).date).toBe('2026-12-10');
});

test.each(['kg', 'lb'] as const)('a %s weigh-in is posted in the unit typed, not converted', async (unit) => {
  mockCreate.mockResolvedValue(row({ weight: 176.4, unit }));
  await saveWeighIn({ date: '2026-12-10', weight: 176.4, unit });
  expect(mockCreate).toHaveBeenCalledWith({ date: '2026-12-10', weight: 176.4, unit });
});

test('the note is trimmed, and a blank one is left out', async () => {
  mockCreate.mockResolvedValue(row());
  await saveWeighIn({ date: '2026-12-10', weight: 80, unit: 'kg', note: '  after gym ' });
  await saveWeighIn({ date: '2026-12-10', weight: 80, unit: 'kg', note: '   ' });
  expect(mockCreate.mock.calls).toEqual([
    [{ date: '2026-12-10', weight: 80, unit: 'kg', notes: 'after gym' }],
    [{ date: '2026-12-10', weight: 80, unit: 'kg' }],
  ]);
});

test('a failed save rejects with the failure, and nothing is made up', async () => {
  mockCreate.mockRejectedValue(new Error('offline'));
  await expect(saveWeighIn({ date: '2026-12-10', weight: 80, unit: 'kg' })).rejects.toThrow('offline');
});

// A weight is health data: these files hold it, so none of them may send analytics or log.
test.each([
  'data/weighIns.ts',
  'data/weightProgress.ts',
  'data/useBodyWeight.ts',
  'data/useHealthBodyMass.ts',
  'data/bodyWeightPoints.ts',
  'data/bodyWeightChange.ts',
  'body/progress.ts',
  'onboarding/bodyWeight.ts',
])('src/lib/%s sends no analytics and logs nothing', (file) => {
  const source = readFileSync(join(__dirname, '..', 'lib', file), 'utf8');
  expect(source).not.toMatch(/\btrack\(|@\/lib\/analytics|console\.|Sentry|posthog/i);
});
