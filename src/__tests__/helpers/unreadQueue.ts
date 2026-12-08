// A stored offline queue that cannot be read yet: the Keychain read fails, hangs, or works,
// as the test says (the getItemAsync spy pattern of authBilling.test.ts).
import * as SecureStore from 'expo-secure-store';

import { loadQueue, setQueueAccount, __resetForTests, __resetMemoryForTests, type QueuedMutation } from '@/lib/offline/queue';

export const QUEUE_STORAGE_KEY = 'lume.offline.queue';
export const realRead = SecureStore.getItemAsync;

export type ReadControl = { mode: 'fail' | 'hold' | 'real'; release: () => void };

export function readControl(): ReadControl {
  const control: ReadControl = { mode: 'fail', release: () => undefined };
  jest.spyOn(SecureStore, 'getItemAsync').mockImplementation(async (key, options) => {
    if (control.mode === 'fail') throw new Error('keychain locked');
    if (control.mode === 'hold') await new Promise<void>((release) => (control.release = release));
    return realRead(key, options);
  });
  return control;
}

/** Stores the writes, restarts signed in as A, and leaves the read failing. */
export async function storeUnread(writes: QueuedMutation[]): Promise<ReadControl> {
  await __resetForTests();
  await setQueueAccount('a');
  await SecureStore.setItemAsync(QUEUE_STORAGE_KEY, JSON.stringify(writes));
  const read = readControl();
  __resetMemoryForTests();
  await loadQueue();
  return read;
}
