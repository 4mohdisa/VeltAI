// Whether the screen is still on show, for an answer that comes after an await: one
// that lands after the user closed the screen opens, shows and navigates nothing.
import { useEffect, useRef, type RefObject } from 'react';

import { queueSession } from '@/lib/offline/queue';

export function useMounted(): RefObject<boolean> {
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  return mounted;
}

/** Call when a request starts: the check it returns is true while the screen is still on show
 *  and the session the request started in is still the signed in one. */
export function useStillHere(): () => () => boolean {
  const mounted = useMounted();
  return () => {
    const session = queueSession();
    return () => mounted.current && queueSession() === session;
  };
}
