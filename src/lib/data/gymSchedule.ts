// Gym-schedule data hooks — the seam between the schedule/template/patterns
// screens and the backend. Every hook tries the API on mount and degrades to an
// empty/null state on any failure (no throws), so the screens render their
// empty/loading states with or without a backend. Mutations (createTemplate,
// setScheduleDay, completeSession, …) are called directly via `api.gym.*` from
// the screens, wrapped in try/catch there.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';

import { api } from '@/lib/api';
import { queueSession, subscribe } from '@/lib/offline/queue';
import { isExercises, isPatterns, isProgress, isSchedule, isTemplates, isToday } from './gymShapes';
import { readInSession, storeInSession } from './session';
import type {
  ExerciseFilters,
  ExerciseLibraryItem,
  ExerciseProgress,
  GymPatterns,
  TodayWorkout,
  WeeklySchedule,
  WorkoutTemplate,
} from '@/lib/types';

/** Generic mount-fetch with graceful fallback. `deps` re-runs the fetch; the
 *  returned refetch() re-runs it on demand. loading starts true and only clears
 *  asynchronously (in .finally), so there's no synchronous setState-in-effect.
 *  isError says whether the last read failed, so a caller can tell the
 *  fallback apart from a real empty result. A read answered after its user signed
 *  out is dropped, and one with a body `isShape` rejects is a failed read. */
export function useApi<T>(
  fetcher: () => Promise<T>,
  fallback: T,
  deps: readonly unknown[] = [],
  isShape: (answer: unknown) => boolean = () => true,
): {
  data: T;
  loading: boolean;
  isError: boolean;
  refetch: () => void;
  revalidate: () => void;
} {
  const [data, setData] = useState<T>(fallback);
  const [loading, setLoading] = useState(true);
  const [isError, setIsError] = useState(false);
  const [nonce, setNonce] = useState(0);

  // A change in `deps` re-runs the fetch below. Flag it as loading during render
  // (React's adjust-state-on-prop-change pattern) so the previous data stays on
  // screen labelled as loading, and the effect still never sets state synchronously.
  const [fetchedDeps, setFetchedDeps] = useState(deps);
  if (deps.length !== fetchedDeps.length || deps.some((d, i) => !Object.is(d, fetchedDeps[i]))) {
    setFetchedDeps(deps);
    setLoading(true);
  }

  // The last account's answer goes in the render that sees the change, as for useGymRange.
  const session = useSyncExternalStore(subscribe, queueSession);
  const [readIn, setReadIn] = useState(session);
  if (readIn !== session) {
    setReadIn(session);
    setData(fallback);
    setLoading(true);
    setIsError(false);
  }

  // revalidate (below) reads through these instead of closing over fetcher/
  // isShape directly, so its own identity can stay empty-deps and stable —
  // see its comment. Updated in a layout effect, not during render, so they hold
  // the latest values before any effect (a focus revalidate included) runs.
  const fetcherRef = useRef(fetcher);
  const isShapeRef = useRef(isShape);
  useLayoutEffect(() => {
    fetcherRef.current = fetcher;
    isShapeRef.current = isShape;
  });

  useEffect(() => {
    let active = true;
    readInSession(fetcher(), isShape)
      .then((d) => {
        if (!active) return;
        setData(d);
        setIsError(false);
      })
      .catch(() => {
        if (!active) return;
        setData(fallback);
        setIsError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
    // fetcher/fallback/isShape are intentionally excluded — the caller's `deps`, nonce
    // and session control when the fetch re-runs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, nonce, session]);

  const refetch = useCallback(() => {
    setLoading(true);
    setNonce((n) => n + 1);
  }, []);

  // Same read as refetch, without the loading flash — for a background
  // revalidate (e.g. a screen regaining focus) where blanking the card to a
  // skeleton would be a visible regression, not a refresh. Reads fetcher/
  // isShape through the refs above rather than closing over them, so this
  // callback's own identity stays stable — a caller listing it in a
  // useFocusEffect/useCallback deps array won't have that effect re-fire on
  // every re-render revalidate's own resolution causes. The session change above starts
  // its own read, so one of the last account's, failed or not, changes nothing here.
  // A failed background read changes nothing either: loaded data stays on screen, and
  // only a load or refetch sets the error state.
  const revalidate = useCallback(() => {
    storeInSession(readInSession(fetcherRef.current(), isShapeRef.current), (d) => {
      setData(d);
      setIsError(false);
    }).catch(() => undefined);
  }, []);

  return { data, loading, isError, refetch, revalidate };
}

export function useToday(): {
  today: TodayWorkout | null;
  loading: boolean;
  isError: boolean;
  refetch: () => void;
  revalidate: () => void;
} {
  const { data, loading, isError, refetch, revalidate } = useApi<TodayWorkout | null>(() => api.gym.getToday(), null, [], isToday);
  return { today: data, loading, isError, refetch, revalidate };
}

export function useSchedule(): {
  schedule: WeeklySchedule;
  loading: boolean;
  isError: boolean;
  refetch: () => void;
  revalidate: () => void;
} {
  const { data, loading, isError, refetch, revalidate } = useApi<WeeklySchedule>(() => api.gym.getSchedule(), [], [], isSchedule);
  return { schedule: data, loading, isError, refetch, revalidate };
}

export function useTemplates(): {
  templates: WorkoutTemplate[];
  loading: boolean;
  isError: boolean;
  refetch: () => void;
  revalidate: () => void;
} {
  const { data, loading, isError, refetch, revalidate } = useApi<WorkoutTemplate[]>(() => api.gym.getTemplates(), [], [], isTemplates);
  return { templates: data, loading, isError, refetch, revalidate };
}

/** null skips the read, for a caller with nothing to look up. */
export function useExercises(filters?: ExerciseFilters | null): {
  exercises: ExerciseLibraryItem[];
  loading: boolean;
  isError: boolean;
  refetch: () => void;
} {
  // Serialize the filter object into the dependency list so the fetch re-runs
  // when the caller changes category/search.
  const key = JSON.stringify(filters ?? {});
  const { data, loading, isError, refetch } = useApi<ExerciseLibraryItem[]>(
    () => (filters === null ? Promise.resolve([]) : api.gym.getExercises(filters)),
    [],
    [key],
    isExercises,
  );
  return { exercises: data, loading, isError, refetch };
}

export function useGymPatterns(): {
  patterns: GymPatterns | null;
  loading: boolean;
  isError: boolean;
  refetch: () => void;
} {
  const { data, loading, isError, refetch } = useApi<GymPatterns | null>(() => api.gym.getGymPatterns(), null, [], isPatterns);
  return { patterns: data, loading, isError, refetch };
}

export function useExerciseProgress(name: string, limit?: number): {
  progress: ExerciseProgress | null;
  loading: boolean;
  isError: boolean;
  refetch: () => void;
} {
  const { data, loading, isError, refetch } = useApi<ExerciseProgress | null>(
    () => (name ? api.gym.getExerciseProgress(name, limit) : Promise.resolve(null)),
    null,
    [name, limit],
    isProgress,
  );
  return { progress: data, loading, isError, refetch };
}
