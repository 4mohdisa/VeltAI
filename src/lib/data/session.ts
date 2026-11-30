// Answers belong to the user who asked: one that comes after they left is dropped.
import { queueSession } from '@/lib/offline/queue';
import { isText, withFields } from './gymShapes';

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
