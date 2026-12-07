// BodyFigure — Lume's own simple body silhouette (PHASE4_ROWS.md rows 37 and 39):
// one shape per body region (bodyRegions.ts), front or back, in one flat tint.
// `highlights` maps a muscle group to 0..1 and lays the streak accent over that
// group's regions at that strength. Original artwork, no anatomical detail.
import { useTranslation } from 'react-i18next';
import Svg, { Circle, Line, Polygon } from 'react-native-svg';

import { categoryAccent, color } from '@/lib/design/tokens';
import type { BodyType } from '@/lib/types';

import { bodyRegions, type BodyRegion, type BodyView } from './bodyRegions';

export type BodyFigureProps = {
  bodyType: BodyType;
  /** Height in points; the figure is half as wide. */
  size: number;
  tint?: string;
  view?: BodyView;
  /** Muscle group (a MUSCLE_GROUPS name) → 0..1. Groups left out stay in the base tint. */
  highlights?: Readonly<Record<string, number>>;
  /** Hide the figure from screen readers when text beside it already says what it shows. */
  decorative?: boolean;
};

const VIEW_LABEL_KEY: Record<BodyView, string> = {
  front: 'onboarding.bodyType.figureLabel',
  back: 'onboarding.bodyType.figureLabelBack',
};

const LABEL_KEY: Record<BodyType, string> = {
  skinny: 'onboarding.bodyType.skinny',
  skinny_fat: 'onboarding.bodyType.skinnyFat',
  average: 'onboarding.bodyType.average',
  overweight: 'onboarding.bodyType.overweight',
  muscular: 'onboarding.bodyType.muscular',
};

const EDGE = 3;

function RegionShape({ region, fill, opacity, testID }: { region: BodyRegion; fill: string; opacity?: number; testID: string }) {
  if (region.kind === 'circle') {
    return <Circle testID={testID} cx={region.cx} cy={region.cy} r={region.r} fill={fill} opacity={opacity} />;
  }
  if (region.kind === 'line') {
    return (
      <Line
        testID={testID}
        x1={region.x1}
        y1={region.y1}
        x2={region.x2}
        y2={region.y2}
        stroke={fill}
        strokeWidth={region.width}
        strokeLinecap="round"
        opacity={opacity}
      />
    );
  }
  return (
    <Polygon
      testID={testID}
      points={region.points}
      fill={fill}
      stroke={fill}
      strokeWidth={EDGE}
      strokeLinejoin="round"
      opacity={opacity}
    />
  );
}

export function BodyFigure({
  bodyType,
  size,
  tint = color.label,
  view = 'front',
  highlights,
  decorative = false,
}: BodyFigureProps) {
  const { t } = useTranslation();
  const regions = bodyRegions(bodyType, view);
  return (
    <Svg
      testID="body-figure"
      width={size / 2}
      height={size}
      viewBox="0 0 100 200"
      accessible={!decorative}
      accessibilityRole={decorative ? undefined : 'image'}
      accessibilityLabel={decorative ? undefined : t(VIEW_LABEL_KEY[view], { type: t(LABEL_KEY[bodyType]) })}
      accessibilityElementsHidden={decorative}
      importantForAccessibility={decorative ? 'no-hide-descendants' : 'yes'}
    >
      {regions.map((region) => (
        <RegionShape key={region.id} region={region} fill={tint} testID={`body-figure-${region.id}`} />
      ))}
      {regions.map((region) => {
        const level = Math.min(1, Math.max(0, (region.group && highlights?.[region.group]) || 0));
        return level > 0 ? (
          <RegionShape
            key={region.id}
            region={region}
            fill={categoryAccent.streak}
            opacity={level}
            testID={`body-figure-highlight-${region.id}`}
          />
        ) : null;
      })}
    </Svg>
  );
}
