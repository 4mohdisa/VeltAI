// The device's calendar day, for a screen that stays open past midnight.
import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { addDays, fromIso } from '@/lib/date/localDate';
import { todayISO } from './mappers';

/** Report the next local midnight, then the one after it. A day can be 23 or 25 hours
 *  long, so each is read off the calendar. Timers stop in the background, so a return
 *  to the foreground reports too and sets the timer again. */
function subscribeToDay(onChange: () => void): () => void {
  let timer: ReturnType<typeof setTimeout>;
  const schedule = () => {
    timer = setTimeout(check, fromIso(addDays(todayISO(), 1)).getTime() - Date.now());
  };
  const check = () => {
    clearTimeout(timer);
    schedule();
    onChange();
  };
  schedule();
  const sub = AppState.addEventListener('change', (next) => {
    if (next === 'active') check();
  });
  return () => {
    clearTimeout(timer);
    sub.remove();
  };
}

/** Today as YYYY-MM-DD, re-rendering the caller when the day changes. */
export const useLocalDay = (): string => useSyncExternalStore(subscribeToDay, todayISO, todayISO);
