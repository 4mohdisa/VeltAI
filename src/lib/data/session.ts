// Answers belong to the user who asked: one that comes after they left is dropped, and
// what was already loaded for them goes when another account signs in.
import { queueAccount, queueSession, subscribe } from '@/lib/offline/queue';
import { hydrateCustomGoals, useSettingsStore } from '@/lib/settings/store';
import { useFoodStore } from './foodStore';
import { isText, withFields } from './gymShapes';
import { useGymStore } from './gymStore';
import { useUserStore } from './userStore';

let loadedFor = queueAccount();

/** Empty the stores when one account directly replaced another. A sign-out empties them
 *  itself (resetAllStores), and what is entered signed out stays for the next sign-in.
 *  The account now signed in then gets back the custom goals it saved on this device. */
function dropOtherAccount(): void {
  const account = queueAccount();
  if (account === loadedFor) return;
  const isSwitch = loadedFor !== undefined && account !== undefined;
  loadedFor = account;
  if (isSwitch) {
    useFoodStore.getState().reset();
    useGymStore.getState().reset();
    useUserStore.getState().resetProfile();
    useSettingsStore.getState().reset();
  }
  if (account !== undefined) void hydrateCustomGoals(account);
}

// ponytail: the queue tells of a new account once its writes are stored, so a read of that
// account answered in those milliseconds is emptied too. Tell before storing if it is ever seen.
subscribe(dropOtherAccount);

/** Put what a request answers in the stores, unless its user has signed out by then.
 *  False when it was dropped, a failure included: a 401 of a session that is over says
 *  nothing about the next one. */
export async function storeInSession<T>(request: Promise<T>, store: (answer: T) => void): Promise<boolean> {
  const startedIn = queueSession();
  const left = () => queueSession() !== startedIn;
  let answer: T;
  try {
    answer = await request;
  } catch (e) {
    if (left()) return false;
    throw e;
  }
  if (left()) return false;
  store(answer);
  return true;
}

/** What a request answers, for a screen. Rejects when its user has signed out by then, or
 *  the answer is not the shape expected, so neither is shown and neither passes for empty. */
export async function readInSession<T>(request: Promise<T>, isShape: (answer: unknown) => boolean): Promise<T> {
  const isShown = await storeInSession(request, (answer) => {
    if (!isShape(answer)) throw new Error('unexpected answer');
  });
  if (!isShown) throw new Error('the account changed');
  return request;
}

/** What a send answers once its row is stored. */
export const isSaved = withFields({ id: isText });
