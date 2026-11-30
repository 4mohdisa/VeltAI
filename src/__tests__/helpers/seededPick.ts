/** Picks one of a list, the same way every time for the same seed (mulberry32). */
export type Pick = <T>(from: readonly T[]) => T;

export function pickFrom(seed: number): Pick {
  let state = seed;
  return (from) => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return from[((t ^ (t >>> 14)) >>> 0) % from.length];
  };
}
