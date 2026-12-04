import { useCallback, useRef } from 'react';

type Listed = { id: string; name: string };

/** A create the server takes no Idempotency-Key for, made safe to try again by hand. The
 *  rows listed before a draft's first try are noted; a later try (after one that failed
 *  once the server had saved it, as a timeout can) first looks for a new row with the
 *  draft's name and sends nothing when it is there. A rename between tries is not matched. */
export function useCreateOnce(list: () => Promise<Listed[]>) {
  const before = useRef<Set<string> | null>(null);
  return useCallback(
    async (name: string, create: () => Promise<unknown>): Promise<void> => {
      const seen = before.current;
      const rows = await list();
      before.current ??= new Set(rows.map((row) => row.id));
      if (seen !== null && rows.some((row) => !seen.has(row.id) && row.name === name)) return;
      await create();
    },
    [list],
  );
}
