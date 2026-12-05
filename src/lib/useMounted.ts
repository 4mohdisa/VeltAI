// Whether the screen is still on show, for an answer that comes after an await: one
// that lands after the user closed the screen opens, shows and navigates nothing.
import { useEffect, useRef, type RefObject } from 'react';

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
