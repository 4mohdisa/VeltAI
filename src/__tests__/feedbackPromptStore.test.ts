// PHASE4_ROWS.md row 14a, step 2: the feedback prompt state survives a relaunch
// (src/lib/feedback/promptStore.ts). Secure storage is the in-memory mock;
// every time is an explicit epoch value.
import { FEATURE_KEYS } from '@/lib/feedback/features';
import { loadFeedbackPromptState, recordLaunch, saveFeedbackPromptState } from '@/lib/feedback/promptStore';
import { INITIAL_FEEDBACK_PROMPT_STATE, type FeedbackPromptState } from '@/lib/feedback/throttle';
import { setItem, STORAGE_KEYS } from '@/lib/storage/secureStore';
import { pickFrom, type Pick } from './helpers/seededPick';
import * as secureStoreMock from './mocks/expoSecureStore';

const T0 = Date.UTC(2026, 10, 1, 9, 0, 0);

const SAVED: FeedbackPromptState = {
  sessionCount: 3,
  lastPromptAt: T0,
  lastPromptByFeature: { barcode_scan: T0 },
};

/** A fresh copy of promptStore.ts, as after an app relaunch: the same storage. */
const relaunch = () => {
  const secureStore = jest.requireActual('@/lib/storage/secureStore');
  let mod!: typeof import('@/lib/feedback/promptStore');
  jest.isolateModules(() => {
    jest.doMock('@/lib/storage/secureStore', () => secureStore);
    mod = jest.requireActual('@/lib/feedback/promptStore');
  });
  return mod;
};

beforeEach(() => {
  secureStoreMock.__reset();
});

test('nothing saved reads as the initial state', async () => {
  await expect(loadFeedbackPromptState()).resolves.toEqual(INITIAL_FEEDBACK_PROMPT_STATE);
});

test('save then load returns the same state', async () => {
  await saveFeedbackPromptState(SAVED);
  await expect(loadFeedbackPromptState()).resolves.toEqual(SAVED);
});

test('a fresh module after a relaunch still reads the saved state', async () => {
  await saveFeedbackPromptState(SAVED);
  await expect(relaunch().loadFeedbackPromptState()).resolves.toEqual(SAVED);
});

test.each([
  ['invalid JSON', '{not json'],
  ['a value of the wrong shape', JSON.stringify({ sessionCount: 'three' })],
])('%s reads as the initial state without throwing', async (_label, raw) => {
  await setItem(STORAGE_KEYS.feedbackPrompt, raw);
  await expect(loadFeedbackPromptState()).resolves.toEqual(INITIAL_FEEDBACK_PROMPT_STATE);
});

test('a feature key this build does not know is dropped on load', async () => {
  await setItem(
    STORAGE_KEYS.feedbackPrompt,
    JSON.stringify({
      ...SAVED,
      lastPromptByFeature: { barcode_scan: T0, retired_feature: T0 },
    }),
  );
  await expect(loadFeedbackPromptState()).resolves.toEqual(SAVED);
});

test('save reports true when the write lands', async () => {
  await expect(saveFeedbackPromptState(SAVED)).resolves.toBe(true);
});

test('a write that does not land resolves false without throwing', async () => {
  const write = jest.spyOn(secureStoreMock, 'setItemAsync').mockRejectedValueOnce(new Error('keychain locked'));
  await expect(saveFeedbackPromptState(SAVED)).resolves.toBe(false);
  await expect(loadFeedbackPromptState()).resolves.toEqual(INITIAL_FEEDBACK_PROMPT_STATE);
  write.mockRestore();
});

test('recordLaunch adds one session per call and saves it', async () => {
  await expect(recordLaunch()).resolves.toMatchObject({ sessionCount: 1 });
  await expect(relaunch().recordLaunch()).resolves.toMatchObject({ sessionCount: 2 });
  await expect(loadFeedbackPromptState()).resolves.toEqual({ ...INITIAL_FEEDBACK_PROMPT_STATE, sessionCount: 2 });
});

test('recordLaunch saves a prompt time later than now as now', async () => {
  const now = jest.spyOn(Date, 'now').mockReturnValue(T0);
  await saveFeedbackPromptState({ ...SAVED, lastPromptAt: T0 + 400 * 24 * 60 * 60 * 1000, lastPromptByFeature: { barcode_scan: T0 + 1 } });
  await recordLaunch();
  await expect(loadFeedbackPromptState()).resolves.toEqual({ ...SAVED, sessionCount: 4 });
  now.mockRestore();
});

test('a record that could not be read is not written over', async () => {
  await saveFeedbackPromptState(SAVED);
  const read = jest.spyOn(secureStoreMock, 'getItemAsync').mockRejectedValue(new Error('keychain'));
  await expect(recordLaunch()).resolves.toEqual({ ...INITIAL_FEEDBACK_PROMPT_STATE, sessionCount: 1 });
  read.mockRestore();
  await expect(loadFeedbackPromptState()).resolves.toEqual(SAVED);
});

test('a top-level key this build does not know is dropped on load, so it is not saved back', async () => {
  await setItem(STORAGE_KEYS.feedbackPrompt, JSON.stringify({ ...SAVED, retiredField: 1 }));
  await expect(loadFeedbackPromptState()).resolves.toEqual(SAVED);
});

// Row 31, round 255: property tests on the stored record. Seeded, so a failure replays.
describe('stored record properties', () => {
  const RUNS = 300;
  const KEYS = ['sessionCount', 'lastPromptAt', 'lastPromptByFeature'];
  const OTHER_KEYS = ['retired_feature', 'paywall', '__proto__', 'constructor', '', 'x'];
  const INTS = [0, 1, 2, 3, 41, -1, T0, T0 + 1, 1e15];
  const MISFITS: unknown[] = [null, true, '3', 'null', [], {}, [T0], { barcode_scan: T0 }, 1.5, -0];

  const forEachRun = async (check: (pick: Pick) => Promise<void>) => {
    for (let run = 0; run < RUNS; run++) {
      secureStoreMock.__reset();
      await check(pickFrom(255_000 + run));
    }
  };

  const anyValid = (pick: Pick): FeedbackPromptState => ({
    sessionCount: pick(INTS),
    lastPromptAt: pick([null, ...INTS]),
    lastPromptByFeature: Object.fromEntries(FEATURE_KEYS.filter(() => pick([true, false])).map((f) => [f, pick(INTS)])),
  });

  const store = (record: unknown) => setItem(STORAGE_KEYS.feedbackPrompt, typeof record === 'string' ? record : JSON.stringify(record));

  /** Read must resolve, hold only the three known fields, and keep a feature only if the record held it with that time. */
  const loadChecked = async (stored: Record<string, unknown>) => {
    const loaded = await loadFeedbackPromptState();
    expect(Object.keys(loaded).sort()).toEqual([...KEYS].sort());
    const storedByFeature = (stored.lastPromptByFeature ?? {}) as Record<string, unknown>;
    for (const [feature, at] of Object.entries(loaded.lastPromptByFeature)) {
      expect(FEATURE_KEYS).toContain(feature);
      expect(storedByFeature[feature]).toBe(at);
    }
    return loaded;
  };

  test('a random valid record round trips unchanged, through save and a relaunch', async () => {
    await forEachRun(async (pick) => {
      const record = anyValid(pick);
      await expect(saveFeedbackPromptState(record)).resolves.toBe(true);
      await expect(loadChecked(record)).resolves.toEqual(record);
      await expect(relaunch().loadFeedbackPromptState()).resolves.toEqual(record);
    });
  });

  test('unknown keys, at the top or among the features, are dropped and the rest is kept', async () => {
    await forEachRun(async (pick) => {
      const record = anyValid(pick);
      const extra = Object.fromEntries(OTHER_KEYS.filter(() => pick([true, false])).map((k) => [k, pick(MISFITS)]));
      const stored = { ...extra, ...record, lastPromptByFeature: { ...extra, ...record.lastPromptByFeature } };
      await store(stored);
      await expect(loadChecked(stored)).resolves.toEqual(record);
    });
  });

  test('a missing or wrong-type field reads as the initial state', async () => {
    await forEachRun(async (pick) => {
      const stored: Record<string, unknown> = { ...anyValid(pick) };
      const field = pick(KEYS);
      const misfit = pick([undefined, ...MISFITS]);
      const fits =
        (field === 'sessionCount' && typeof misfit === 'number') ||
        (field === 'lastPromptAt' && (misfit === null || typeof misfit === 'number')) ||
        (field === 'lastPromptByFeature' && typeof misfit === 'object' && misfit !== null);
      if (fits) return;
      stored[field] = misfit;
      await store(stored);
      await expect(loadChecked(stored)).resolves.toEqual(INITIAL_FEEDBACK_PROMPT_STATE);
    });
  });

  test('a feature time that is not a number is dropped', async () => {
    await forEachRun(async (pick) => {
      const record = anyValid(pick);
      const feature = pick(FEATURE_KEYS);
      const misfit = pick(MISFITS.filter((v) => typeof v !== 'number'));
      const stored = { ...record, lastPromptByFeature: { ...record.lastPromptByFeature, [feature]: misfit } };
      const { [feature]: _dropped, ...kept } = record.lastPromptByFeature;
      await store(stored);
      await expect(loadChecked(stored)).resolves.toEqual({ ...record, lastPromptByFeature: kept });
    });
  });

  test('corrupt JSON never throws and reads as the initial state', async () => {
    await forEachRun(async (pick) => {
      const json = JSON.stringify(anyValid(pick));
      const cut = pick(Array.from({ length: json.length - 1 }, (_, i) => i + 1));
      const raw = pick([json.slice(0, cut), `${json.slice(0, cut)}${pick(['{', '"', ',', ']'])}${json.slice(cut)}`, '', 'undefined', 'NaN']);
      let parses = true;
      try {
        JSON.parse(raw);
      } catch {
        parses = false;
      }
      if (parses) return;
      await store(raw);
      await expect(loadFeedbackPromptState()).resolves.toEqual(INITIAL_FEEDBACK_PROMPT_STATE);
    });
  });

  test('a failed read gives the initial state, and the stored record is not written over', async () => {
    await forEachRun(async (pick) => {
      const record = anyValid(pick);
      await saveFeedbackPromptState(record);
      const read = jest.spyOn(secureStoreMock, 'getItemAsync').mockRejectedValueOnce(new Error('keychain'));
      await expect(loadFeedbackPromptState()).resolves.toEqual(INITIAL_FEEDBACK_PROMPT_STATE);
      read.mockRestore();
      await expect(saveFeedbackPromptState(anyValid(pick))).resolves.toBe(false);
      await expect(loadFeedbackPromptState()).resolves.toEqual(record);
    });
  });

  test('a failed write resolves false and keeps the record that was there', async () => {
    await forEachRun(async (pick) => {
      const record = anyValid(pick);
      await saveFeedbackPromptState(record);
      await loadFeedbackPromptState();
      const write = jest.spyOn(secureStoreMock, 'setItemAsync').mockRejectedValueOnce(new Error('keychain locked'));
      await expect(saveFeedbackPromptState(anyValid(pick))).resolves.toBe(false);
      write.mockRestore();
      await expect(loadFeedbackPromptState()).resolves.toEqual(record);
    });
  });
});
