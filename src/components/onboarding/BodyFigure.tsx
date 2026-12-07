// BodyFigure — Lume's own simple body silhouette (PHASE4_ROWS.md row 37): a head,
// torso, arms and legs drawn from six landmark half-widths per body type, so each
// type reads as a different build. Original artwork, one flat tint, no detail.
import { useTranslation } from 'react-i18next';
import Svg, { Circle, Line, Polygon } from 'react-native-svg';

import { color } from '@/lib/design/tokens';
import type { BodyType } from '@/lib/types';

export type BodyFigureProps = {
  bodyType: BodyType;
  /** Height in points; the figure is half as wide. */
  size: number;
  tint?: string;
};

type Shape = { shoulder: number; chest: number; waist: number; hip: number; thigh: number; calf: number; arm: number };

// Half-widths in viewBox units (the figure is 100 wide and 200 tall).
export const BODY_SHAPES: Record<BodyType, Shape> = {
  skinny: { shoulder: 19, chest: 15, waist: 12, hip: 14, thigh: 7, calf: 4.5, arm: 3.5 },
  skinny_fat: { shoulder: 19, chest: 16, waist: 17, hip: 17, thigh: 8, calf: 5, arm: 4 },
  average: { shoulder: 21, chest: 18, waist: 15, hip: 17, thigh: 8.5, calf: 5.5, arm: 4.5 },
  overweight: { shoulder: 23, chest: 22, waist: 24, hip: 24, thigh: 12, calf: 7, arm: 6 },
  muscular: { shoulder: 27, chest: 23, waist: 15, hip: 20, thigh: 10, calf: 7, arm: 6.5 },
};

const LABEL_KEY: Record<BodyType, string> = {
  skinny: 'onboarding.bodyType.skinny',
  skinny_fat: 'onboarding.bodyType.skinnyFat',
  average: 'onboarding.bodyType.average',
  overweight: 'onboarding.bodyType.overweight',
  muscular: 'onboarding.bodyType.muscular',
};

const CENTRE = 50;
const EDGE = 3;

/** A closed outline, symmetric about `cx`, through [y, halfWidth] rows from top to bottom. */
function outline(cx: number, rows: readonly (readonly [number, number])[]): string {
  const left = rows.map(([y, half]) => `${cx - half},${y}`);
  const right = [...rows].reverse().map(([y, half]) => `${cx + half},${y}`);
  return [...left, ...right].join(' ');
}

export function BodyFigure({ bodyType, size, tint = color.label }: BodyFigureProps) {
  const { t } = useTranslation();
  const s = BODY_SHAPES[bodyType];
  const soft = { fill: tint, stroke: tint, strokeWidth: EDGE, strokeLinejoin: 'round' } as const;
  return (
    <Svg
      testID="body-figure"
      width={size / 2}
      height={size}
      viewBox="0 0 100 200"
      accessible
      accessibilityRole="image"
      accessibilityLabel={t('onboarding.bodyType.figureLabel', { type: t(LABEL_KEY[bodyType]) })}
    >
      <Circle cx={CENTRE} cy={15} r={10} fill={tint} />
      <Polygon
        testID="body-figure-torso"
        points={outline(CENTRE, [
          [25, 5],
          [37, s.shoulder],
          [56, s.chest],
          [80, s.waist],
          [100, s.hip],
          [106, s.hip],
        ])}
        {...soft}
      />
      {[-1, 1].map((side) => (
        <Line
          key={`arm${side}`}
          x1={CENTRE + side * (s.shoulder + s.arm - 1)}
          y1={42}
          x2={CENTRE + side * (s.shoulder + s.arm + 3)}
          y2={100}
          stroke={tint}
          strokeWidth={s.arm * 2}
          strokeLinecap="round"
        />
      ))}
      {[-1, 1].map((side) => (
        <Polygon
          key={`leg${side}`}
          points={outline(CENTRE + side * (s.thigh + 1), [
            [104, s.thigh],
            [150, s.calf],
            [190, s.calf * 0.8],
          ])}
          {...soft}
        />
      ))}
    </Svg>
  );
}
