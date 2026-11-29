// Row 14a · The last feature the user finished using: its key and when, nothing
// else, and only in memory. The feedback chip asks about this one.
import { create } from 'zustand';

import type { FeatureKey } from './features';

export type FeatureUse = { feature: FeatureKey; at: number };

/** How long after a use its chip may still appear; later, the question has no context. */
const RECENT_USE_MS = 10 * 60 * 1000;

export const useFeatureUse = create<{ last: FeatureUse | null; reset: () => void }>((set) => ({
  last: null,
  reset: () => set({ last: null }),
}));

/** Call once where a feature's action completes. */
export const recordFeatureUse = (feature: FeatureKey) =>
  useFeatureUse.setState({ last: { feature, at: Date.now() } });

export const isRecentUse = (use: FeatureUse, now: number): boolean => now - use.at < RECENT_USE_MS;
