// Clerk's token cache contract, backed by the app's secure-store wrappers. A read that
// fails, or misses the launch limit, is never a null token: Clerk would send it as a
// signed-out device, whose 401 ends the session, and save the answer's token over the
// good one. A rejected read is a request Clerk does not send, so the launch starts signed
// out while the read goes on, and ClerkBridge restores the session from what it finds.
import { sleep } from '@/lib/api';
import { withinLaunchLimit } from '@/lib/storage/launchRead';
import { readItem, setItem } from '@/lib/storage/secureStore';

const RETRY_STEP_MS = 300;

// The last token read or saved under each key: later reads need no Keychain.
const known = new Map<string, string>();
const reading = new Map<string, Promise<string | null>>();
let late: Promise<string | null> | null = null;

/** Reads, waiting longer each time, until the Keychain answers. */
async function readUntilAnswered(key: string): Promise<string | null> {
  for (let attempt = 1; ; attempt++) {
    try {
      const token = await readItem(key);
      if (token !== null && !known.has(key)) known.set(key, token);
      return known.get(key) ?? token; // one saved meanwhile is newer
    } catch {
      await sleep(attempt * RETRY_STEP_MS);
    }
  }
}

/** Overlapping calls share one read. */
function readToken(key: string): Promise<string | null> {
  const read = reading.get(key) ?? readUntilAnswered(key).finally(() => reading.delete(key));
  reading.set(key, read);
  return read;
}

/** The read a launch went on without; null when none did, or once taken. */
export function takeLateToken(): Promise<string | null> | null {
  const read = late;
  late = null;
  return read;
}

export const clerkTokenCache = {
  getToken: async (key: string): Promise<string | null> => {
    const token = known.get(key);
    if (token !== undefined) return token;
    const read = readToken(key);
    try {
      return await withinLaunchLimit(read);
    } catch (e) {
      late = read;
      throw e;
    }
  },
  // setItem reports whether the write landed; Clerk's contract wants void.
  saveToken: async (key: string, value: string): Promise<void> => {
    known.set(key, value);
    await setItem(key, value);
  },
};
