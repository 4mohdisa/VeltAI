// Energy-balance data hooks — the seam between the dashboard card / energy screen
// and GET /api/energy-balance[/week]. Both degrade to null on any failure, a late
// or wrong-shaped answer included (no throws), so the UI renders its empty state with or without a backend. loading
// starts true and only clears asynchronously (in .finally), so there's no
// synchronous setState inside a useEffect body.
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';

import { api } from '@/lib/api';
import { queueSession, subscribe } from '@/lib/offline/queue';
import { isEnergyDay, isEnergyWeek } from './gymShapes';
import { todayISO } from './mappers';
import { readInSession } from './session';
import type { EnergyBalance, WeeklyEnergyBalance } from '@/lib/types';

// One fetch per key (the date) and signed in session, plus a re-run per refetch. fetcher must be a
// module-level function so its identity never changes between renders.
function useApi<T>(fetcher: (key: string) => Promise<T>, key: string): {
  data: T | null;
  loading: boolean;
  refetch: () => void;
} {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [nonce, setNonce] = useState(0);

  // The last account's answer goes in the render that sees the change, before the new read.
  const session = useSyncExternalStore(subscribe, queueSession);
  const [readIn, setReadIn] = useState(session);
  if (readIn !== session) {
    setReadIn(session);
    setData(null);
    setLoading(true);
  }

  useEffect(() => {
    let active = true;
    fetcher(key)
      .then((d) => {
        if (active) setData(d);
      })
      .catch(() => {
        if (active) setData(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetcher, key, nonce, session]);

  const refetch = useCallback(() => {
    setLoading(true);
    setNonce((n) => n + 1);
  }, []);
  return { data, loading, refetch };
}

const fetchBalance = (day: string) => readInSession(api.energy.getBalance(day), isEnergyDay);
const fetchWeek = (end: string) => readInSession(api.energy.getWeek(end), isEnergyWeek);

export function useEnergyBalance(date?: string): {
  balance: EnergyBalance | null;
  loading: boolean;
  refetch: () => void;
} {
  // Default to the DEVICE-local date: food logs are stamped with todayISO(),
  // so the balance must ask for the same day — near midnight the server's
  // calendar (LUME_TIMEZONE) can be a day off from the user's.
  const day = date ?? todayISO();
  const { data, loading, refetch } = useApi<EnergyBalance>(fetchBalance, day);
  return { balance: data, loading, refetch };
}

export function useEnergyWeek(end: string = todayISO()): {
  week: WeeklyEnergyBalance | null;
  loading: boolean;
  refetch: () => void;
} {
  // Same local-calendar anchoring for the 7-day window. A screen that stays open past
  // midnight passes its day: the React Compiler keeps the default from the first render.
  const { data, loading, refetch } = useApi<WeeklyEnergyBalance>(fetchWeek, end);
  return { week: data, loading, refetch };
}
