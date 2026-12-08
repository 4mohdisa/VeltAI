// PHASE4_ROWS.md row 14a, step 2: the feedback prompt state survives a relaunch
// (src/lib/feedback/promptStore.ts). Secure storage is the in-memory mock;
// every time is an explicit epoch value.
import { loadFeedbackPromptState, recordLaunch, saveFeedbackPromptState } from '@/lib/feedback/promptStore';
import { INITIAL_FEEDBACK_PROMPT_STATE, type FeedbackPromptState } from '@/lib/feedback/throttle';
import { setItem, STORAGE_KEYS } from '@/lib/storage/secureStore';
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
