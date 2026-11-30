// useGymPatterns (src/lib/data/gymSchedule.ts) passes useApi's isError through,
// so a patterns card can tell "the read failed" from "no patterns yet". Mounts
// the real hook through the shared harness and mocks @/lib/api at the module
// boundary.
import { useGymPatterns } from '@/lib/data/gymSchedule';

import { readHook } from './helpers/useApiHarness';

const mockGetGymPatterns = jest.fn();
jest.mock('@/lib/api', () => ({
  api: { gym: { getGymPatterns: (...args: unknown[]) => mockGetGymPatterns(...args) } },
}));

const PATTERNS = {
  most_trained_muscles: ['chest'],
  least_trained_muscles: ['calves'],
  avg_sessions_per_week: 3,
  adherence_rate: 0.8,
  customization_rate: 0.2,
  most_missed_day: 'Friday',
  muscle_volume_map: null,
  last_rebuilt: null,
};

beforeEach(() => mockGetGymPatterns.mockReset());

test('useGymPatterns reports isError when the load fails', async () => {
  mockGetGymPatterns.mockRejectedValueOnce(new TypeError('Network request failed'));
  expect(await readHook(useGymPatterns)).toMatchObject({ patterns: null, loading: false, isError: true });
});

test('useGymPatterns reports no error when the load succeeds', async () => {
  mockGetGymPatterns.mockResolvedValueOnce(PATTERNS);
  expect(await readHook(useGymPatterns)).toMatchObject({ patterns: PATTERNS, loading: false, isError: false });
});

test.each<[string, unknown]>([
  ['a list', []],
  ['an empty object', {}],
  ['a rate that is text', { ...PATTERNS, adherence_rate: '0.8' }],
])('useGymPatterns rejects %s: the empty value, as a failed read', async (_label, answer) => {
  mockGetGymPatterns.mockResolvedValueOnce(answer);
  expect(await readHook(useGymPatterns)).toMatchObject({ patterns: null, loading: false, isError: true });
});

test('useGymPatterns takes null for a real empty answer', async () => {
  mockGetGymPatterns.mockResolvedValueOnce(null);
  expect(await readHook(useGymPatterns)).toMatchObject({ patterns: null, loading: false, isError: false });
});
