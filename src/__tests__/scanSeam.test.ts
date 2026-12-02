// Scan seam (src/lib/data/scan.ts) — pipeline wiring, sync fallback, status
// transitions, and the discard signal, exercised over the REAL foodStore.
// Hermetic: the API client and the poller are jest.fn()s; no network, no timers
// beyond a microtask flush (and fake timers for the mock no-image path).
/* eslint-disable import/first -- jest.mock must be hoisted above the imports it replaces */
const mockConfirm = jest.fn();
jest.mock('@/lib/api', () => ({
  // ApiError must be the REAL class: scan.ts branches on `instanceof ApiError`
  // (the 402 entitlement path), and a mock without it makes that check throw.
  ApiError: jest.requireActual('@/lib/api').ApiError,
  isTransient: jest.requireActual('@/lib/api').isTransient,
  // The confirm reaches the server through the offline queue.
  replayQueuedPost: (_path: string, body: unknown) => mockConfirm(body),
  api: {
    scan: {
      pipeline: jest.fn(),
      pipelineMulti: jest.fn(),
      analyze: jest.fn(),
      correction: jest.fn(),
      feedback: jest.fn(),
    },
    foodSearch: { barcode: jest.fn() },
  },
}));
jest.mock('@/lib/data/scanPoller', () => ({ startScanPoller: jest.fn(() => jest.fn()) }));

import { api, ApiError, type FoodLog, type ScanAngleImage, type ScanEstimate, type ScanResults } from '@/lib/api';
import { startScanPoller } from '@/lib/data/scanPoller';
import {
  discardScannedItem,
  lookupBarcodeAsync,
  lookupBarcodeResult,
  scanChainsSettled,
  slotForNow,
  startMultiPhotoScan,
  startPhotoScan,
  updateFoodLogStatus,
} from '@/lib/data/scan';
import { useFoodStore, type StoredFoodItem } from '@/lib/data/foodStore';
import { hasPendingCreate } from '@/lib/data/mutations';
import { aiDetectedItems } from '@/lib/mock/ai';

// scan.ts guards its warns behind __DEV__; make sure it exists in the node env.
(globalThis as { __DEV__?: boolean }).__DEV__ = false;

const pipelineMock = api.scan.pipeline as jest.Mock;
const pipelineMultiMock = api.scan.pipelineMulti as jest.Mock;
const analyzeMock = api.scan.analyze as jest.Mock;
const confirmMock = mockConfirm;
const correctionMock = api.scan.correction as jest.Mock;
const pollerMock = startScanPoller as jest.Mock;

// Await the REAL in-flight scan chains (pipeline → then/catch → fallback →
// confirm) rather than racing a timer. scan.ts starts them fire-and-forget (the
// capture screen navigates away immediately), so it exposes a settlement handle;
// a setTimeout(0) guess here used to let work leak past the test boundary and
// blow up on a torn-down environment under load.
const flush = () => scanChainsSettled();

const allItems = () => useFoodStore.getState().meals.flatMap((m) => m.items);
const idsNow = () => new Set(allItems().map((i) => i.id));
const newSince = (pre: Set<string>) => allItems().filter((i) => !pre.has(i.id));

const baseLog: FoodLog = {
  id: 'log-1',
  user_id: 'u1',
  date: '2026-07-24',
  meal_type: 'Lunch',
  food_name: 'Grilled chicken',
  brand: null,
  barcode: null,
  quantity: 150,
  unit: 'g',
  calories: 250,
  protein: 30,
  carbs: 0,
  fat: 12,
  fibre: 0,
  source: 'scan',
  created_at: '2026-07-24T02:00:00Z',
  status: 'ready',
  scan_results: { scan_session_id: 'sess-1', confidence: { score: 85, label: 'high' } },
};
const makeLog = (overrides: Partial<FoodLog>): FoodLog => ({ ...baseLog, ...overrides });

const altEst = (weight_g: number): ScanEstimate => ({
  region_id: 1,
  food_name: 'Alt',
  weight_g,
  confidence: 0.5,
  macro_source: 'gemini',
  calories_per_100g: 100,
  protein_per_100g: 5,
  carbs_per_100g: 10,
  fat_per_100g: 3,
  fibre_per_100g: 1,
});

const syncScanResult = {
  food_name: 'Chicken salad',
  brand: '',
  quantity: 320,
  unit: 'g',
  calories: 410,
  protein: 35,
  carbs: 12,
  fat: 22,
  fibre: 4,
  confidence: 0.8,
  scan_session_id: 'sess-sync',
};

/** A pending 'analyzing' placeholder row, created straight on the store. */
const pendingRow = () =>
  useFoodStore.getState().logMeal('Lunch', { name: 'Analyzing…', quantityG: 0, calories: 0, protein: 0, carbs: 0, fat: 0 }, 'photo', true);

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  useFoodStore.getState().reset();
  confirmMock.mockResolvedValue({ id: 'a1b2c3d4-1111-4222-8333-444455556666' });
  correctionMock.mockResolvedValue({ success: true, calibration_updated: false });
});
afterEach(() => {
  jest.restoreAllMocks();
});

describe('slotForNow', () => {
  test.each([
    [8, 'Breakfast'],
    [10, 'Breakfast'],
    [11, 'Lunch'],
    [14, 'Lunch'],
    [15, 'Snacks'],
    [16, 'Snacks'],
    [17, 'Dinner'],
    [23, 'Dinner'],
  ])('hour %i → %s', (hour, want) => {
    expect(slotForNow(new Date(2026, 6, 24, hour))).toBe(want);
  });
});

describe('startPhotoScan (async pipeline)', () => {
  test('logs a pending row, stores the session id, and wires the poller to it', async () => {
    pipelineMock.mockResolvedValue({ log_id: 'log-1', scan_session_id: 'sess-1', status: 'analyzing' });
    const pre = idsNow();
    startPhotoScan('IMG', 'image/png');

    // Capture-first: the placeholder is in the store synchronously.
    const rows = newSince(pre);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ name: 'Analyzing…', pending: true });

    await flush();
    expect(pipelineMock).toHaveBeenCalledWith('IMG', 'image/png');
    expect(newSince(pre)[0].scanSessionId).toBe('sess-1');
    expect(pollerMock).toHaveBeenCalledTimes(1);
    expect(pollerMock.mock.calls[0][0]).toBe('log-1');

    // Poller reports ready → the SAME local row fills in for review.
    const onReady = pollerMock.mock.calls[0][1] as (log: FoodLog) => void;
    onReady(makeLog({}));
    expect(newSince(pre)[0]).toMatchObject({
      name: 'Grilled chicken',
      quantityG: 150,
      calories: 250,
      confidence: 0.85, // score 85 → 0..1
      status: 'ready',
      estimatedWeightG: 150,
      pending: false,
    });
  });

  test('poller failure flips the row to the failed card', async () => {
    pipelineMock.mockResolvedValue({ log_id: 'log-1', scan_session_id: 'sess-1', status: 'analyzing' });
    const pre = idsNow();
    startPhotoScan('IMG');
    await flush();
    expect(pipelineMock).toHaveBeenCalledWith('IMG', 'image/jpeg'); // default mime
    const onFailed = pollerMock.mock.calls[0][2] as () => void;
    onFailed();
    expect(newSince(pre)[0]).toMatchObject({ name: 'Scan failed', status: 'failed' });
  });

  // A start answer the poller cannot follow fails at once: no 130 s of polling an
  // undefined row, and no second paid scan through the sync fallback.
  test.each([
    ['a plain {}', {}],
    ['an empty log_id', { log_id: '', scan_session_id: 'sess-1' }],
    ['a log_id that is not text', { log_id: 7, scan_session_id: 'sess-1' }],
    ['no body', null],
  ])('%s flips the row to the failed card without polling', async (_label, answer) => {
    pipelineMock.mockResolvedValue(answer);
    const pre = idsNow();
    startPhotoScan('IMG');
    await flush();
    expect(pollerMock).not.toHaveBeenCalled();
    expect(analyzeMock).not.toHaveBeenCalled();
    expect(newSince(pre)[0]).toMatchObject({ name: 'Scan failed', status: 'failed' });
  });

  // trackScanStart used to throw on these, so its pending create was never forgotten.
  test.each([
    ['no body', null],
    ['an object with no log_id', { scan_session_id: 'sess-1', status: 'analyzing' }],
  ])('a start answer with %s leaves no pending create', async (_label, answer) => {
    pipelineMock.mockResolvedValue(answer);
    const pre = idsNow();
    startPhotoScan('IMG');
    const [row] = newSince(pre);
    await flush();
    expect(hasPendingCreate(row.id)).toBe(false);
    expect(newSince(pre)[0]).toMatchObject({ name: 'Scan failed', status: 'failed' });
    expect(pipelineMock).toHaveBeenCalledTimes(1);
    expect(analyzeMock).not.toHaveBeenCalled();
  });

  test('a valid start answer is tracked until it lands, then polled', async () => {
    let answer!: (v: unknown) => void;
    pipelineMock.mockReturnValue(new Promise((r) => (answer = r)));
    const pre = idsNow();
    startPhotoScan('IMG');
    const [row] = newSince(pre);
    expect(hasPendingCreate(row.id)).toBe(true);
    answer({ log_id: 'log-1', scan_session_id: 'sess-1', status: 'analyzing' });
    await flush();
    expect(hasPendingCreate(row.id)).toBe(false);
    expect(pollerMock.mock.calls[0][0]).toBe('log-1');
    expect(newSince(pre)[0]).toMatchObject({ scanSessionId: 'sess-1', serverLogId: 'log-1' });
  });

  test('pipeline rejection falls back to sync /api/scan and confirms directly (no review)', async () => {
    pipelineMock.mockRejectedValue(new Error('503'));
    analyzeMock.mockResolvedValue(syncScanResult);
    const pre = idsNow();
    const slot = startPhotoScan('IMG');
    await flush();

    expect(analyzeMock).toHaveBeenCalledWith('IMG', 'image/jpeg');
    expect(pollerMock).not.toHaveBeenCalled();
    expect(newSince(pre)[0]).toMatchObject({
      name: 'Chicken salad',
      quantityG: 320,
      calories: 410,
      status: 'confirmed',
      scanSessionId: 'sess-sync',
    });
    expect(confirmMock).toHaveBeenCalledWith(
      expect.objectContaining({
        meal_type: slot,
        food_name: 'Chicken salad',
        quantity: 320,
        unit: 'g',
        calories: 410,
        fibre: 4,
        scan_session_id: 'sess-sync',
      }),
    );
  });

  // A malformed sync answer would save a food named undefined; it fails instead.
  test.each([
    ['a plain {}', {}],
    ['no food_name', { ...syncScanResult, food_name: undefined }],
    ['a food_name that is not text', { ...syncScanResult, food_name: 7 }],
    ['an empty food_name', { ...syncScanResult, food_name: '' }],
    ['missing calories', { ...syncScanResult, calories: undefined }],
    ['no body', null],
  ])('sync fallback answering %s flips the row to failed and saves nothing', async (_label, answer) => {
    pipelineMock.mockRejectedValue(new Error('503'));
    analyzeMock.mockResolvedValue(answer);
    const pre = idsNow();
    startPhotoScan('IMG');
    await flush();
    expect(analyzeMock).toHaveBeenCalledTimes(1);
    expect(newSince(pre)[0]).toMatchObject({ name: 'Scan failed', status: 'failed' });
    expect(confirmMock).not.toHaveBeenCalled();
  });

  test('pipeline AND sync fallback both failing flips the row to failed', async () => {
    pipelineMock.mockRejectedValue(new Error('down'));
    analyzeMock.mockRejectedValue(new Error('down'));
    const pre = idsNow();
    startPhotoScan('IMG');
    await flush();
    expect(newSince(pre)[0]).toMatchObject({ name: 'Scan failed', status: 'failed' });
    expect(confirmMock).not.toHaveBeenCalled();
  });

  // The no-image path is reached only when the capture itself FAILED. It used
  // to log three invented foods ('Chicken stir-fry 420 kcal', 'Jasmine rice',
  // 'Cooking oil') into the user's real day after a fake 1.6 s "analyzing"
  // delay, while the UI toasted "Scanning your meal…". This file runs with
  // __DEV__ = false, i.e. as a release build, so it is the release contract
  // that is asserted here: write NOTHING.
  test('no image in a RELEASE build writes nothing — a failed capture never fabricates a meal', () => {
    jest.useFakeTimers();
    try {
      const pre = idsNow();
      startPhotoScan();
      expect(newSince(pre)).toHaveLength(0);
      jest.advanceTimersByTime(5000);
      expect(newSince(pre)).toHaveLength(0);
      expect(pipelineMock).not.toHaveBeenCalled();
    } finally {
      jest.useRealTimers();
    }
  });

  test('no image in a DEV build still runs the mock flow (the keyless offline demo)', () => {
    const g = globalThis as { __DEV__?: boolean };
    g.__DEV__ = true;
    jest.useFakeTimers();
    try {
      const pre = idsNow();
      startPhotoScan();
      const skeletons = newSince(pre);
      expect(skeletons).toHaveLength(aiDetectedItems.length);
      expect(skeletons.every((r) => r.pending)).toBe(true);

      jest.advanceTimersByTime(1600);
      const resolved = newSince(pre);
      expect(resolved.map((r) => r.name)).toEqual(aiDetectedItems.map((d) => d.name));
      expect(resolved.every((r) => !r.pending)).toBe(true);
      expect(pipelineMock).not.toHaveBeenCalled();
    } finally {
      jest.useRealTimers();
      g.__DEV__ = false;
    }
  });
});

test('a scan at 00:30 local is filed under the local date, not the UTC one', async () => {
  // 13:30 UTC on 30 Nov is 00:30 on 1 Dec in Sydney; mocked, so any machine's zone will do.
  jest.useFakeTimers({ now: Date.UTC(2026, 10, 30, 13, 30), doNotFake: ['nextTick', 'setImmediate', 'setTimeout', 'clearTimeout', 'queueMicrotask'] });
  const sydney = (d: Date) => new Date(d.getTime() + 11 * 60 * 60 * 1000);
  const mocks = [
    jest.spyOn(Date.prototype, 'getFullYear').mockImplementation(function (this: Date) { return sydney(this).getUTCFullYear(); }),
    jest.spyOn(Date.prototype, 'getMonth').mockImplementation(function (this: Date) { return sydney(this).getUTCMonth(); }),
    jest.spyOn(Date.prototype, 'getDate').mockImplementation(function (this: Date) { return sydney(this).getUTCDate(); }),
  ];
  const bodies: { date?: string }[] = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = jest.fn(async (_url, init) => {
    bodies.push(JSON.parse(String(init?.body)));
    return { ok: true, status: 202, json: async () => ({ data: { log_id: 'log-1', scan_session_id: 'sess-1' }, error: null }) } as Response;
  });
  const { scan } = jest.requireActual<typeof import('@/lib/api')>('@/lib/api').api;
  pipelineMock.mockImplementation(scan.pipeline);
  pipelineMultiMock.mockImplementation(scan.pipelineMulti);

  startPhotoScan('IMG');
  startMultiPhotoScan([{ image_base64: 'T', angle: 'top' }, { image_base64: 'S', angle: 'side' }]);
  await flush();

  globalThis.fetch = realFetch;
  mocks.forEach((m) => m.mockRestore());
  jest.useRealTimers();
  expect(bodies.map((b) => b.date)).toEqual(['2026-12-01', '2026-12-01']);
});

describe('startMultiPhotoScan', () => {
  // The meal photo scan from a meal's "Add to dinner" (DESIGN_INTENT.md Fix 1).
  const mealOf = (id: string) => useFoodStore.getState().meals.find((m) => m.items.some((i) => i.id === id))?.slot;

  test.each([
    ['one image', [{ image_base64: 'ONE', angle: 'top' }]],
    ['2+ images', [{ image_base64: 'T', angle: 'top' }, { image_base64: 'S', angle: 'side' }]],
  ] as [string, ScanAngleImage[]][])('%s: a given slot logs the pending row to that meal', async (_label, images) => {
    pipelineMock.mockResolvedValue({ log_id: 'log-1', scan_session_id: 'sess-1', status: 'analyzing' });
    pipelineMultiMock.mockResolvedValue({ log_id: 'log-m', scan_session_id: 'sess-m', status: 'analyzing' });
    const pre = idsNow();
    expect(startMultiPhotoScan(images, 'Dinner')).toBe('Dinner');
    expect(mealOf(newSince(pre)[0].id)).toBe('Dinner');
    await flush();
  });

  test('one image delegates to the single-image path', async () => {
    pipelineMock.mockResolvedValue({ log_id: 'log-1', scan_session_id: 'sess-1', status: 'analyzing' });
    startMultiPhotoScan([{ image_base64: 'ONE', angle: 'top' }]);
    await flush();
    expect(pipelineMock).toHaveBeenCalledWith('ONE', 'image/jpeg');
    expect(pipelineMultiMock).not.toHaveBeenCalled();
  });

  test('2+ images call the multi pipeline and wire the poller + session id', async () => {
    pipelineMultiMock.mockResolvedValue({ log_id: 'log-m', scan_session_id: 'sess-m', status: 'analyzing' });
    const images: ScanAngleImage[] = [
      { image_base64: 'T', angle: 'top' },
      { image_base64: 'S', angle: 'side' },
    ];
    const pre = idsNow();
    startMultiPhotoScan(images);
    await flush();
    expect(pipelineMultiMock).toHaveBeenCalledWith(images);
    expect(pipelineMock).not.toHaveBeenCalled();
    expect(pollerMock.mock.calls[0][0]).toBe('log-m');
    expect(newSince(pre)[0].scanSessionId).toBe('sess-m');
  });

  test.each<{ name: string; images: ScanAngleImage[]; want: string }>([
    {
      name: 'top angle present → top image',
      images: [
        { image_base64: 'S', angle: 'side' },
        { image_base64: 'T', angle: 'top' },
      ],
      want: 'T',
    },
    {
      name: 'no top angle → first image',
      images: [
        { image_base64: 'S', angle: 'side', mime_type: 'image/png' },
        { image_base64: 'O', angle: 'oblique' },
      ],
      want: 'S',
    },
  ])('multi pipeline rejection falls back to sync with the primary shot ($name)', async ({ images, want }) => {
    pipelineMultiMock.mockRejectedValue(new Error('503'));
    analyzeMock.mockResolvedValue(syncScanResult);
    startMultiPhotoScan(images);
    await flush();
    const primary = images.find((im) => im.image_base64 === want)!;
    expect(analyzeMock).toHaveBeenCalledWith(want, primary.mime_type ?? 'image/jpeg');
  });
});

describe('updateFoodLogStatus', () => {
  const pick = (r: StoredFoodItem) => ({
    status: r.status,
    scanSessionId: r.scanSessionId,
    confidence: r.confidence,
    estimatedWeightG: r.estimatedWeightG,
    angleAgreement: r.angleAgreement,
    needsConfirmation: r.needsConfirmation,
    reconciliationNote: r.reconciliationNote,
    alternateWeightG: r.alternateWeightG,
  });

  test.each<{ name: string; scanResults: ScanResults; want: ReturnType<typeof pick> }>([
    {
      name: 'multi-angle metadata carried onto the row',
      scanResults: {
        scan_session_id: 'sess-r',
        confidence: { score: 85, label: 'high' },
        angle_agreement: 0.62,
        needs_user_confirmation: true,
        reconciliation_note: 'Angles disagree on rice weight',
        alternate_estimates: [altEst(120), altEst(80)],
      },
      want: {
        status: 'ready',
        scanSessionId: 'sess-r',
        confidence: 0.85,
        estimatedWeightG: 150,
        angleAgreement: 0.62,
        needsConfirmation: true,
        reconciliationNote: 'Angles disagree on rice weight',
        alternateWeightG: 200, // sum of the alternate estimates
      },
    },
    {
      name: 'single-shot scan → no angle metadata',
      scanResults: { scan_session_id: 'sess-r' },
      want: {
        status: 'ready',
        scanSessionId: 'sess-r',
        confidence: undefined,
        estimatedWeightG: 150,
        angleAgreement: undefined,
        needsConfirmation: undefined,
        reconciliationNote: undefined,
        alternateWeightG: undefined,
      },
    },
    {
      name: 'null agreement / false confirmation / zero-weight alternates normalise to undefined',
      scanResults: {
        scan_session_id: 'sess-r',
        angle_agreement: null,
        needs_user_confirmation: false,
        reconciliation_note: '',
        alternate_estimates: [altEst(0)],
      },
      want: {
        status: 'ready',
        scanSessionId: 'sess-r',
        confidence: undefined,
        estimatedWeightG: 150,
        angleAgreement: undefined,
        needsConfirmation: undefined,
        reconciliationNote: undefined,
        alternateWeightG: undefined,
      },
    },
  ])('ready: $name', ({ scanResults, want }) => {
    const id = pendingRow();
    updateFoodLogStatus(id, 'ready', makeLog({ scan_results: scanResults }));
    const row = allItems().find((i) => i.id === id)!;
    expect(row).toMatchObject({ name: 'Grilled chicken', quantityG: 150, calories: 250, pending: false });
    expect(pick(row)).toEqual(want);
  });

  // A 'ready' poll answer the row cannot show is a failed scan: the failed card with
  // Retry, no undefined name or figure in the row, and no second poller.
  test.each<[string, Record<string, unknown>]>([
    ['food_name missing', { food_name: undefined }],
    ['food_name not text', { food_name: 42 }],
    ['calories as text', { calories: '250' }],
    ['calories NaN', { calories: Number.NaN }],
    ['a macro missing', { protein: undefined }],
    ['quantity as text', { quantity: '150' }],
  ])('ready with %s shows the failed card', async (_label, broken) => {
    pipelineMock.mockResolvedValue({ log_id: 'log-1', scan_session_id: 'sess-1', status: 'analyzing' });
    const pre = idsNow();
    startPhotoScan('IMG');
    await flush();
    const onReady = pollerMock.mock.calls[0][1] as (log: FoodLog) => void;
    onReady(makeLog(broken as Partial<FoodLog>));
    expect(newSince(pre)[0]).toMatchObject({ name: 'Scan failed', status: 'failed', calories: 0, protein: 0 });
    expect(pollerMock).toHaveBeenCalledTimes(1);
  });

  test('failed keeps the row and surfaces the failed card', () => {
    const id = pendingRow();
    updateFoodLogStatus(id, 'failed');
    expect(allItems().find((i) => i.id === id)).toMatchObject({
      name: 'Scan failed',
      status: 'failed',
      calories: 0,
      pending: false,
    });
  });

  test('ready with no log payload degrades to the failed card', () => {
    const id = pendingRow();
    updateFoodLogStatus(id, 'ready', null);
    expect(allItems().find((i) => i.id === id)).toMatchObject({ name: 'Scan failed', status: 'failed' });
  });
});

describe('discardScannedItem', () => {
  test('with a scan session: sends the discard correction and deletes the row', () => {
    const store = useFoodStore.getState();
    const id = store.logMeal('Dinner', { name: 'Rice', quantityG: 100, calories: 130, protein: 3, carbs: 28, fat: 1 }, 'photo', false);
    store.updateScannedItem(id, { status: 'ready', scanSessionId: 'sess-d', estimatedWeightG: 100 });

    discardScannedItem(id);

    expect(correctionMock).toHaveBeenCalledTimes(1);
    expect(correctionMock).toHaveBeenCalledWith(
      expect.objectContaining({
        scan_session_id: 'sess-d',
        correction_type: 'discard',
        food_name_original: 'Rice',
        food_name_corrected: '',
        weight_original_g: 100,
        weight_corrected_g: 0,
        calories_original: 130,
        calories_corrected: 0,
        protein_original: 3,
        carbs_original: 28,
        fat_original: 1,
        macro_source_original: 'pipeline',
      }),
    );
    expect(allItems().some((i) => i.id === id)).toBe(false);
  });

  test('without a scan session: no correction call, row still deleted', () => {
    const store = useFoodStore.getState();
    const id = store.logMeal('Dinner', { name: 'Rice', quantityG: 100, calories: 130, protein: 3, carbs: 28, fat: 1 }, 'photo', false);
    discardScannedItem(id);
    expect(correctionMock).not.toHaveBeenCalled();
    expect(allItems().some((i) => i.id === id)).toBe(false);
  });
});

// --- Entitlement (402): out of free scans -----------------------------------
// The sync endpoint is gated identically, so a 402 must NOT fall through to the
// fallback (that would just burn a second refusal and leave a stuck skeleton).
describe('scan quota exhausted', () => {
  const quotaError = () =>
    new ApiError(402, "You've used all your free scans for today.", { upgradeRequired: true, feature: 'ai_scan' });

  test('402 on the single-image pipeline does not call the sync fallback and drops the placeholder', async () => {
    const pre = idsNow();
    pipelineMock.mockRejectedValueOnce(quotaError());
    analyzeMock.mockClear();

    startPhotoScan('IMG', 'image/jpeg');
    await flush();

    expect(analyzeMock).not.toHaveBeenCalled();
    // No orphaned "Analyzing…" skeleton left behind.
    expect(newSince(pre)).toHaveLength(0);
  });

  test('402 on the multi pipeline does not call the sync fallback', async () => {
    const pre = idsNow();
    pipelineMultiMock.mockRejectedValueOnce(quotaError());
    analyzeMock.mockClear();

    startMultiPhotoScan([
      { image_base64: 'A', angle: 'top' },
      { image_base64: 'B', angle: 'side' },
    ]);
    await flush();

    expect(analyzeMock).not.toHaveBeenCalled();
    expect(newSince(pre)).toHaveLength(0);
  });

  test('a NON-402 failure still falls back (the quota check must not swallow real errors)', async () => {
    pipelineMock.mockRejectedValueOnce(new ApiError(503, 'no key'));
    analyzeMock.mockClear();
    analyzeMock.mockResolvedValueOnce({
      food_name: 'Toast', quantity: 50, unit: 'g', calories: 120,
      protein: 4, carbs: 20, fat: 2, fibre: 1, confidence: 70, scan_session_id: 's9',
    });
    confirmMock.mockResolvedValueOnce({ id: 'srv-9' });

    startPhotoScan('IMG', 'image/jpeg');
    await flush();

    expect(analyzeMock).toHaveBeenCalledWith('IMG', 'image/jpeg');
  });
});

// Release build (__DEV__ is false above): a failed lookup is a network problem,
// reported apart from a product the database does not have.
describe('lookupBarcodeResult', () => {
  const barcodeMock = api.foodSearch.barcode as jest.Mock;

  test('a 404 is an unknown product', async () => {
    barcodeMock.mockRejectedValueOnce(new ApiError(404, 'not found'));
    await expect(lookupBarcodeResult('0000000000000')).resolves.toEqual({ status: 'notFound' });
  });

  test.each([
    ['offline', new TypeError('Network request failed')],
    ['a timeout', Object.assign(new Error('request timed out'), { timedOut: true })],
    ['a 5xx', new ApiError(503, 'unavailable')],
  ])('%s is a failed lookup, not an unknown product', async (_label, error) => {
    barcodeMock.mockRejectedValueOnce(error);
    await expect(lookupBarcodeResult('9300605000000')).resolves.toEqual({ status: 'failed' });
  });

  // A 2xx of another shape is not a product: no nameless sheet, no stuck lookup.
  test.each([
    ['a plain {}', {}],
    ['a list', []],
    ['text', 'ok'],
    ['a missing list that is not a list', { food_name: 'Greek Yoghurt', calories: 59, missing: 3 }],
  ])('%s is a failed lookup, not a product', async (_label, body) => {
    barcodeMock.mockResolvedValueOnce(body);
    await expect(lookupBarcodeResult('9300605000000')).resolves.toEqual({ status: 'failed' });
  });

  test('a match maps the product, and lookupBarcodeAsync still resolves null on failure', async () => {
    barcodeMock.mockResolvedValueOnce({ food_name: 'Greek Yoghurt', brand: 'Chobani', calories: 59, protein: 10, carbs: 4, fat: 0, fibre: 0, serving_size: 170 });
    const found = await lookupBarcodeResult('9300605000000');
    expect(found).toMatchObject({ status: 'found', product: { name: 'Greek Yoghurt', kcalPer100: 59 } });

    barcodeMock.mockRejectedValueOnce(new TypeError('Network request failed'));
    await expect(lookupBarcodeAsync('9300605000000')).resolves.toBeNull();
  });
});
