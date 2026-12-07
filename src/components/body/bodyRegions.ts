// Path data for BodyFigure: the landmark half-widths per body type, and the
// figure cut into one drawable region per body part for the front or back view.
// The regions tile the same silhouette either way; only the cuts and the muscle
// group each one stands for differ. Groups are MUSCLE_GROUPS names (MuscleChart.tsx).
import type { BodyType } from '@/lib/types';

export type BodyView = 'front' | 'back';

type Shape = { shoulder: number; chest: number; waist: number; hip: number; thigh: number; calf: number; arm: number };

type Geometry =
  | { kind: 'circle'; cx: number; cy: number; r: number }
  | { kind: 'polygon'; points: string }
  | { kind: 'line'; x1: number; y1: number; x2: number; y2: number; width: number };

export type BodyRegion = Geometry & { id: string; group?: string };

// Half-widths in viewBox units (the figure is 100 wide and 200 tall).
export const BODY_SHAPES: Record<BodyType, Shape> = {
  skinny: { shoulder: 19, chest: 15, waist: 12, hip: 14, thigh: 7, calf: 4.5, arm: 3.5 },
  skinny_fat: { shoulder: 19, chest: 16, waist: 17, hip: 17, thigh: 8, calf: 5, arm: 4 },
  average: { shoulder: 21, chest: 18, waist: 15, hip: 17, thigh: 8.5, calf: 5.5, arm: 4.5 },
  overweight: { shoulder: 23, chest: 22, waist: 24, hip: 24, thigh: 12, calf: 7, arm: 6 },
  muscular: { shoulder: 27, chest: 23, waist: 15, hip: 20, thigh: 10, calf: 7, arm: 6.5 },
};

type Band = { id: string; group?: string; from: number; to: number };

// Torso bands as [from, to] indexes into the torso rows (neck, shoulder, chest, waist, hip, hip base).
const TORSO_BANDS: Record<BodyView, readonly Band[]> = {
  front: [
    { id: 'shoulders', group: 'shoulders', from: 0, to: 1 },
    { id: 'chest', group: 'chest', from: 1, to: 2 },
    { id: 'core', group: 'core', from: 2, to: 3 },
    { id: 'hips', from: 3, to: 5 },
  ],
  back: [
    { id: 'shoulders', group: 'shoulders', from: 0, to: 1 },
    { id: 'back', group: 'back', from: 1, to: 3 },
    { id: 'glutes', group: 'glutes', from: 3, to: 5 },
  ],
};

const LIMB_GROUPS: Record<BodyView, { upperArm: string; thigh: string; lowerLeg?: string }> = {
  front: { upperArm: 'biceps', thigh: 'quadriceps' },
  back: { upperArm: 'triceps', thigh: 'hamstrings', lowerLeg: 'calves' },
};

const CENTRE = 50;
const SIDES = [
  ['left', -1],
  ['right', 1],
] as const;

type Row = readonly [y: number, half: number];

/** A closed outline, symmetric about `cx`, through [y, halfWidth] rows from top to bottom. */
function outline(cx: number, rows: readonly Row[]): string {
  const left = rows.map(([y, half]) => `${cx - half},${y}`);
  const right = [...rows].reverse().map(([y, half]) => `${cx + half},${y}`);
  return [...left, ...right].join(' ');
}

export function bodyRegions(bodyType: BodyType, view: BodyView): BodyRegion[] {
  const s = BODY_SHAPES[bodyType];
  const limbs = LIMB_GROUPS[view];
  const torso: Row[] = [
    [25, 5],
    [37, s.shoulder],
    [56, s.chest],
    [80, s.waist],
    [100, s.hip],
    [106, s.hip],
  ];
  return [
    { id: 'head', kind: 'circle', cx: CENTRE, cy: 15, r: 10 },
    ...TORSO_BANDS[view].map(
      ({ id, group, from, to }): BodyRegion => ({
        id,
        group,
        kind: 'polygon',
        points: outline(CENTRE, torso.slice(from, to + 1)),
      }),
    ),
    ...SIDES.flatMap(([name, side]): BodyRegion[] => {
      const shoulderX = CENTRE + side * (s.shoulder + s.arm - 1);
      const handX = CENTRE + side * (s.shoulder + s.arm + 3);
      const elbowX = (shoulderX + handX) / 2;
      const legX = CENTRE + side * (s.thigh + 1);
      const width = s.arm * 2;
      return [
        { id: `upper-arm-${name}`, group: limbs.upperArm, kind: 'line', x1: shoulderX, y1: 42, x2: elbowX, y2: 71, width },
        { id: `forearm-${name}`, kind: 'line', x1: elbowX, y1: 71, x2: handX, y2: 100, width },
        {
          id: `thigh-${name}`,
          group: limbs.thigh,
          kind: 'polygon',
          points: outline(legX, [
            [104, s.thigh],
            [150, s.calf],
          ]),
        },
        {
          id: `lower-leg-${name}`,
          group: limbs.lowerLeg,
          kind: 'polygon',
          points: outline(legX, [
            [150, s.calf],
            [190, s.calf * 0.8],
          ]),
        },
      ];
    }),
  ];
}
