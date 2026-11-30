// Clerk environment: key detection + the expo-secure-store token cache.
//
// The publishable key comes from EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY. When it is
// absent the app runs in "local dev auth mode": ClerkProvider is not mounted,
// the auth machine treats the user as a local dev session, and everything stays
// navigable in Expo Go. One warning, once.
import { sleep } from '@/lib/api';
import { readItem, setItem } from '@/lib/storage/secureStore';

export const CLERK_PUBLISHABLE_KEY = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ?? '';

let warned = false;

/** True when a Clerk publishable key is configured. */
export function isClerkEnabled(): boolean {
  const enabled = CLERK_PUBLISHABLE_KEY.length > 0;
  if (!enabled && !warned) {
    warned = true;
    console.warn('Clerk key absent — running in local dev auth mode.');
  }
  return enabled;
}

const READ_ATTEMPTS = 4;
const READ_DELAY_MS = 300;

// The last token read or saved under each key, for a read that fails later.
const known = new Map<string, string | null>();

async function readToken(key: string): Promise<string | null> {
  for (let attempt = 1; ; attempt++) {
    try {
      const token = await readItem(key);
      known.set(key, token);
      return token;
    } catch (e) {
      const last = known.get(key);
      if (last !== undefined) return last;
      if (attempt === READ_ATTEMPTS) throw e;
      await sleep(READ_DELAY_MS);
    }
  }
}

/** Clerk's documented tokenCache contract, backed by the app's secure-store wrappers.
 *  A read that fails is never a null token: Clerk would send it as a signed-out device,
 *  whose 401 ends the session, and save the answer's token over the good one. A rejected
 *  read is a request Clerk does not send. */
export const clerkTokenCache = {
  getToken: readToken,
  // setItem reports whether the write landed; Clerk's contract wants void.
  saveToken: async (key: string, value: string): Promise<void> => {
    known.set(key, value);
    await setItem(key, value);
  },
};
