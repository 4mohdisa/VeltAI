// The Goals Your progress figure: how far the weight has moved across the trend.
// Pure, so the rule can be tested without rendering.
import { round1 } from '@/lib/onboarding/bodyWeight';
import type { BodyWeightPoint } from './bodyWeightPoints';

/** Latest point minus first, to one decimal, in the points' own unit: negative is
 *  weight lost. Null with fewer than two points, where there is no change to show. */
export function bodyWeightChange(points: BodyWeightPoint[]): number | null {
  if (points.length < 2) return null;
  // A change that rounds to -0 is 0.
  return round1(points[points.length - 1].weight - points[0].weight) || 0;
}
