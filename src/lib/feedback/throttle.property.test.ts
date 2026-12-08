// PHASE4_ROWS.md row 31, round 252: property tests on the feature feedback throttle
// (throttle.ts). Seeded random sequences of prompts, Settings ratings and clock moves run
// under a fake clock; every run is replayable from its seed.
import { FEATURE_KEYS, type FeatureKey } from './features';
import {
  canPromptFeature,
  clampToNow,
  INITIAL_FEEDBACK_PROMPT_STATE,
  recordPrompt,
  type FeedbackPrefs,
  type FeedbackPromptState,
} from './throttle';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const T0 = Date.UTC(2026, 10, 1, 9, 0, 0);
const RUNS = 500;
const STEPS = 60;

/** mulberry32: the same numbers in [0, 1) every time for the same seed. */
function seeded(seed: number) {
  let state = seed;
  const next = () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (max: number) => Math.floor(next() * max);
  const pick = <T>(from: readonly T[]): T => from[int(from.length)];
  return { int, pick, chance: (p: number) => next() < p };
}
type Rng = ReturnType<typeof seeded>;

/** Clock steps around the 24 hour and 30 day edges, plus small and large ones. */
const STEPS_MS = [0, 1, HOUR, DAY - 1, DAY, DAY + 1, 3 * DAY, 30 * DAY - 1, 30 * DAY, 45 * DAY];

function anyPrefs(rng: Rng): FeedbackPrefs {
  return {
    askForFeedback: rng.chance(0.9),
    dontAskAgain: FEATURE_KEYS.filter(() => rng.chance(0.2)),
  };
}

/** What the chip saves after a prompt (FeatureFeedbackChip). */
const afterPrompt = (s: FeedbackPromptState, f: FeatureKey, now: number) => clampToNow(recordPrompt(s, f, now), now);

/** What the Settings rating form saves (FeatureRatingForm): the feature time, not the daily one. */
const afterRating = (s: FeedbackPromptState, f: FeatureKey, now: number) =>
  clampToNow({ ...recordPrompt(s, f, now), lastPromptAt: s.lastPromptAt }, now);

type Event = { kind: 'prompt' | 'rating'; feature: FeatureKey; at: number };

/** One random session: the clock only moves forward. Returns every prompt and rating that happened. */
function simulate(rng: Rng, prefs: FeedbackPrefs): Event[] {
  let state: FeedbackPromptState = { ...INITIAL_FEEDBACK_PROMPT_STATE, sessionCount: rng.int(4) };
  let now = T0;
  const events: Event[] = [];
  for (let i = 0; i < STEPS; i++) {
    now += rng.pick(STEPS_MS);
    const feature = rng.pick(FEATURE_KEYS);
    if (rng.chance(0.15)) {
      state = { ...state, sessionCount: state.sessionCount + 1 };
    } else if (rng.chance(0.2)) {
      state = afterRating(state, feature, now);
      events.push({ kind: 'rating', feature, at: now });
    } else if (canPromptFeature(state, feature, now, rng.chance(0.1), prefs).allowed) {
      state = afterPrompt(state, feature, now);
      events.push({ kind: 'prompt', feature, at: now });
    }
  }
  return events;
}

const forEachRun = (check: (rng: Rng, run: number) => void) => {
  for (let run = 0; run < RUNS; run++) check(seeded(252_000 + run), run);
};

describe('feedback throttle properties', () => {
  test('at most one prompt in any rolling 24 hours', () => {
    forEachRun((rng) => {
      const prompts = simulate(rng, anyPrefs(rng)).filter((e) => e.kind === 'prompt');
      for (let i = 1; i < prompts.length; i++) {
        expect(prompts[i].at - prompts[i - 1].at).toBeGreaterThanOrEqual(DAY);
      }
    });
  });

  test('no prompt for a feature prompted or rated within the last 30 days', () => {
    forEachRun((rng) => {
      const events = simulate(rng, anyPrefs(rng));
      events.forEach((e, i) => {
        if (e.kind !== 'prompt') return;
        const earlier = events.slice(0, i).filter((p) => p.feature === e.feature);
        for (const p of earlier) expect(e.at - p.at).toBeGreaterThanOrEqual(30 * DAY);
      });
    });
  });

  test("no prompt for a feature on the don't ask list, nor with Ask me for feedback off", () => {
    forEachRun((rng) => {
      const prefs = anyPrefs(rng);
      for (const e of simulate(rng, prefs)) {
        if (e.kind !== 'prompt') continue;
        expect(prefs.askForFeedback).toBe(true);
        expect(prefs.dontAskAgain).not.toContain(e.feature);
      }
    });
  });

  test('clampToNow never returns a time after now, and leaves earlier times alone', () => {
    forEachRun((rng) => {
      const now = T0 + (rng.int(200) - 100) * DAY;
      const around = () => now + (rng.int(2001) - 1000) * HOUR;
      const byFeature: Partial<Record<FeatureKey, number>> = {};
      for (const f of FEATURE_KEYS) if (rng.chance(0.5)) byFeature[f] = around();
      const state: FeedbackPromptState = {
        sessionCount: rng.int(5),
        lastPromptAt: rng.chance(0.2) ? null : around(),
        lastPromptByFeature: byFeature,
      };
      const out = clampToNow(state, now);
      expect(out.sessionCount).toBe(state.sessionCount);
      expect(out.lastPromptAt).toBe(state.lastPromptAt === null ? null : Math.min(state.lastPromptAt, now));
      expect(Object.keys(out.lastPromptByFeature).sort()).toEqual(Object.keys(byFeature).sort());
      for (const [f, at] of Object.entries(out.lastPromptByFeature) as [FeatureKey, number][]) {
        expect(at).toBeLessThanOrEqual(now);
        expect(at).toBe(Math.min(byFeature[f] as number, now));
      }
    });
  });

  test('the decision does not depend on the order of records with equal timestamps', () => {
    forEachRun((rng) => {
      const times = [T0, T0 + DAY, T0 + 31 * DAY];
      const records = Array.from({ length: 1 + rng.int(8) }, () => ({ feature: rng.pick(FEATURE_KEYS), at: rng.pick(times) }))
        .sort((a, b) => a.at - b.at);
      // The same records, each group of equal times reversed.
      const swapped = times.flatMap((t) => records.filter((r) => r.at === t).reverse());
      const build = (rs: typeof records) =>
        rs.reduce<FeedbackPromptState>((s, r) => afterPrompt(s, r.feature, r.at), {
          ...INITIAL_FEEDBACK_PROMPT_STATE,
          sessionCount: 2,
        });
      const a = build(records);
      const b = build(swapped);
      const now = T0 + rng.pick(STEPS_MS) + rng.pick(STEPS_MS);
      const prefs = anyPrefs(rng);
      for (const f of FEATURE_KEYS) {
        expect(canPromptFeature(b, f, now, false, prefs)).toEqual(canPromptFeature(a, f, now, false, prefs));
      }
    });
  });
});
