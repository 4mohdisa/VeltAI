// Row 39 data, nothing drawn: the weigh-in model (src/lib/data/weighIns.ts) and the
// weight progress inputs (src/lib/data/weightProgress.ts), read through the real API
// client against a mocked fetch. An unknown weight is a status, never 0.
import { useEffect } from 'react';

import { saveWeighIn, type WeighIn } from '@/lib/data/weighIns';
import { useWeightProgress, weightProgress, type WeightProgress, type WeightWindow } from '@/lib/data/weightProgress';
import { addDays, isoDate } from '@/lib/date/localDate';
import { closeQueueSession, setQueueAccount } from '@/lib/offline/queue';
import { useSettingsStore } from '@/lib/settings/store';
import { act, renderScreen } from './helpers';

const WINDOW_DAYS = 30;
const NOTHING_READ = { points: [], count: 0, includesHealth: false, weighIns: [], weighInsRead: false, unit: 'kg', readFailed: false, refetch: expect.any(Function) };
const day = (ago: number) => addDays(isoDate(), -ago);
const row = (ago: number, weight: number, unit = 'kg', user = 'user-a', notes: string | null = null) => ({
  id: `${user}-${ago}`, user_id: user, date: day(ago), weight, unit, notes, created_at: `${day(ago)}T00:00:00Z`,
});

const json = (data: unknown, status = 200) =>
  Promise.resolve({ ok: status < 300, status, json: async () => ({ data, error: status < 300 ? null : 'error' }) });

let weights: unknown;
let listStatus: number;
let held: (() => void)[];
let hold: boolean;
let posted: unknown[];
const mockFetch = jest.fn((url: string, init?: { method?: string; body?: string }) => {
  if (!url.includes('/api/body-weight')) return json({});
  if (init?.method === 'POST') {
    const body = JSON.parse(init.body ?? '{}');
    posted.push(body);
    return json({ id: 'new', user_id: 'user-a', notes: null, created_at: `${body.date}T00:00:00Z`, ...body });
  }
  const answer = () => (listStatus < 300 ? json(weights) : json(null, listStatus));
  return hold ? new Promise((resolve) => held.push(() => resolve(answer()))) : answer();
});

const settle = () =>
  act(async () => {
    await new Promise((r) => setImmediate(r));
  });

let progress: WeightProgress;
function Probe({ window }: { window: WeightWindow }) {
  const read = useWeightProgress(window);
  useEffect(() => {
    progress = read;
  });
  return null;
}
const read = async (window: WeightWindow = WINDOW_DAYS) => {
  renderScreen(<Probe window={window} />);
  await settle();
};
const lists = () => mockFetch.mock.calls.filter(([url, init]) => url.includes('/api/body-weight') && init?.method !== 'POST').length;

beforeEach(() => {
  weights = [];
  listStatus = 200;
  held = [];
  hold = false;
  posted = [];
  (globalThis as unknown as { fetch: unknown }).fetch = mockFetch;
  useSettingsStore.getState().reset();
});

afterEach(async () => {
  held.splice(0).forEach((answer) => answer());
  await settle();
  await act(closeQueueSession);
});

test('empty read: no weigh-ins is an unknown weight, not 0', async () => {
  await read();
  expect(progress).toEqual({ status: 'empty', ...NOTHING_READ, weighInsRead: true });
});

test('open read: loading, with no weight yet', async () => {
  hold = true;
  await read();
  expect(progress).toEqual({ status: 'loading', ...NOTHING_READ });
});

test('successful read: the latest weight, its source and the change over the window', async () => {
  weights = [row(60, 90), row(20, 84), row(3, 82.5, 'kg', 'user-a', 'after a run')];
  await read();
  expect(progress).toMatchObject({
    status: 'ready',
    first: { date: day(60), weight: 90, source: 'manual' },
    latest: { date: day(3), weight: 82.5, source: 'manual' },
    change: -1.5,
    unit: 'kg',
    count: 3,
    includesHealth: false,
  });
  expect(progress.points.map((p) => p.weight)).toEqual([90, 84, 82.5]);
  expect(progress.weighIns).toEqual<WeighIn[]>([
    { id: 'user-a-60', ownerId: 'user-a', date: day(60), weightKg: 90, note: null },
    { id: 'user-a-20', ownerId: 'user-a', date: day(20), weightKg: 84, note: null },
    { id: 'user-a-3', ownerId: 'user-a', date: day(3), weightKg: 82.5, note: 'after a run' },
  ]);
});

test('one weigh-in inside the window: the latest weight is known, the change is not', async () => {
  weights = [row(60, 90), row(3, 82.5)];
  await read();
  expect(progress).toMatchObject({ status: 'ready', latest: { weight: 82.5 }, change: null });
});

test('failed read: an error with a retry, never an empty or zero weight', async () => {
  // A 4xx is answered once; the API client retries a GET that fails with a 5xx.
  listStatus = 400;
  await read();
  expect(progress).toEqual({ status: 'error', ...NOTHING_READ, readFailed: true });

  listStatus = 200;
  weights = [row(1, 80)];
  await act(async () => progress.refetch());
  await settle();
  expect(progress).toMatchObject({ status: 'ready', latest: { weight: 80 } });
});

test('failed read again: what was already read is held, with the failure beside it', async () => {
  weights = [row(5, 91), row(1, 90, 'kg', 'user-a', 'after a run')];
  await read('all');
  const before = progress.weighIns;
  expect(before.map((w) => w.weightKg)).toEqual([91, 90]);

  listStatus = 400;
  await act(async () => progress.refetch());
  await settle();
  expect(progress).toMatchObject({ status: 'ready', readFailed: true, latest: { weight: 90 }, change: -1 });
  expect(progress.weighIns).toEqual(before);
  expect(progress.points.map((p) => p.weight)).toEqual([91, 90]);

  hold = true;
  await act(async () => progress.refetch());
  expect(progress).toMatchObject({ status: 'ready', readFailed: false, latest: { weight: 90 } });
  hold = false;
  held.splice(0).forEach((answer) => answer());
  await settle();
  expect(progress).toMatchObject({ status: 'ready', readFailed: true });

  listStatus = 200;
  weights = [row(5, 91), row(1, 90), row(0, 89)];
  await act(async () => progress.refetch());
  await settle();
  expect(progress).toMatchObject({ status: 'ready', readFailed: false, latest: { weight: 89 } });
  expect(progress.weighIns.map((w) => w.weightKg)).toEqual([91, 90, 89]);
});

test('failed read after an account change: the last account\'s held weigh-ins are not shown', async () => {
  await act(() => setQueueAccount('user-a'));
  weights = [row(1, 90)];
  await read('all');
  expect(progress.weighIns).toHaveLength(1);

  listStatus = 400;
  await act(() => setQueueAccount('user-b'));
  await settle();
  expect(progress).toEqual({ status: 'error', ...NOTHING_READ, readFailed: true });
});

test('unit conversion: pounds logged read as kg, and the figures follow the weight unit setting', async () => {
  weights = [row(10, 176.4, 'lb'), row(1, 78)];
  await read();
  expect(progress).toMatchObject({ status: 'ready', latest: { weight: 78 }, change: -2, unit: 'kg' });
  expect(progress.weighIns[0].weightKg).toBeCloseTo(80, 1);

  act(() => useSettingsStore.getState().setUnit('weight', 'lb'));
  expect(progress).toMatchObject({ status: 'ready', latest: { weight: 172 }, change: -4.4, unit: 'lb' });
});

test('per-account isolation: the next account never sees the last account\'s weight', async () => {
  await act(() => setQueueAccount('user-a'));
  weights = [row(5, 91), row(1, 90)];
  await read();
  expect(progress).toMatchObject({ status: 'ready', latest: { weight: 90 } });

  hold = true;
  weights = [row(2, 61, 'kg', 'user-b')];
  await act(() => setQueueAccount('user-b'));
  expect(progress).toEqual({ status: 'loading', ...NOTHING_READ });

  held.splice(0).forEach((answer) => answer());
  await settle();
  expect(progress).toMatchObject({ status: 'ready', latest: { weight: 61 }, change: null });
  expect(progress.weighIns.map((w) => w.ownerId)).toEqual(['user-b']);
});

test('whole trend: with no window the change runs from the first point to the latest', async () => {
  weights = [row(400, 95), row(60, 90), row(3, 82.5)];
  await read('all');
  expect(progress).toMatchObject({ status: 'ready', first: { date: day(400), weight: 95 }, change: -12.5, count: 3 });
});

test('count is days with a weight: two entries on one day are one, with no change to show', async () => {
  weights = [row(1, 80), { ...row(1, 81), id: 'later', created_at: `${day(1)}T09:00:00Z` }];
  await read('all');
  expect(progress).toMatchObject({ status: 'ready', count: 1, latest: { weight: 81 }, change: null });
});

test.each([
  ['data', () => (weights = [row(5, 91), row(1, 90)]), 'ready'],
  ['empty', () => undefined, 'empty'],
  ['error', () => (listStatus = 400), 'error'],
  ['loading', () => (hold = true), 'loading'],
])('refetch reads the weights once more from the %s state', async (_name, arrange, status) => {
  arrange();
  await read('all');
  expect(progress.status).toBe(status);
  const before = lists();
  await act(async () => progress.refetch());
  expect(lists()).toBe(before + 1);
});

test('saving a weigh-in posts it as typed and answers in kg; a blank note is left out', async () => {
  const saved = await saveWeighIn({ date: day(0), weight: 176.4, unit: 'lb', note: '  ' });
  expect(posted).toEqual([{ date: day(0), weight: 176.4, unit: 'lb' }]);
  expect(saved.weightKg).toBeCloseTo(80, 1);

  await saveWeighIn({ date: day(0), weight: 80, unit: 'kg', note: ' after a run ' });
  expect(posted[1]).toEqual({ date: day(0), weight: 80, unit: 'kg', notes: 'after a run' });
});

test('a failed save rejects, so nothing reads as saved', async () => {
  mockFetch.mockImplementationOnce(() => json(null, 400));
  await expect(saveWeighIn({ date: day(0), weight: 80, unit: 'kg' })).rejects.toBeDefined();
});

test('the window counts back from today: points before it and after today are left out', () => {
  const points = [
    { date: '2026-10-01', weight: 90, source: 'manual' as const },
    { date: '2026-11-20', weight: 85, source: 'health' as const },
    { date: '2026-12-10', weight: 83, source: 'manual' as const },
  ];
  expect(weightProgress(points, 30, '2026-12-10')).toEqual({ latest: points[2], change: -2 });
  expect(weightProgress(points, 90, '2026-12-10')).toEqual({ latest: points[2], change: -7 });
  expect(weightProgress(points, 'all', '2026-11-25')).toEqual({ latest: points[2], change: -7 });
  expect(weightProgress([], 30, '2026-12-10')).toEqual({ latest: null, change: null });
});
