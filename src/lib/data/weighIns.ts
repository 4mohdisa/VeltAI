// The signed-in user's logged weigh-ins, in kg. The owner is the user the server read
// from the auth token, never one passed in or kept in a shared store. Reads and
// writes go through api.bodyWeight.
import { api, type BodyWeight } from '@/lib/api';
import { displayToKg, type WeightUnit } from '@/lib/units';
import { useBodyWeight } from './useBodyWeight';

export type WeighIn = { id: string; ownerId: string; date: string; weightKg: number; note: string | null };

/** What the user logs: a device calendar day, and a weight in the unit it was typed in. */
export type WeighInEntry = { date: string; weight: number; unit: WeightUnit; note?: string };

export const toWeighIn = (row: BodyWeight): WeighIn => ({
  id: row.id,
  ownerId: row.user_id,
  date: row.date.slice(0, 10),
  weightKg: displayToKg(row.weight, row.unit === 'lb' ? 'lb' : 'kg'),
  note: row.notes,
});

/** Saves one weigh-in as typed; a blank note is left out. Rejects when the save fails. */
export async function saveWeighIn({ date, weight, unit, note }: WeighInEntry): Promise<WeighIn> {
  const notes = note?.trim();
  return toWeighIn(await api.bodyWeight.create({ date, weight, unit, ...(notes ? { notes } : {}) }));
}

/** `error` tells a failed read from a user with no weigh-ins: both have an empty list. */
export function useWeighIns(): { weighIns: WeighIn[]; isLoading: boolean; error: boolean; refetch: () => void } {
  const { data, isLoading, error, refetch } = useBodyWeight();
  return { weighIns: data.map(toWeighIn), isLoading, error, refetch };
}
