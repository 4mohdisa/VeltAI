// FlameGlyph — Lume's own vector streak flame (PHASE4_ROWS.md row 40): a rounded
// outer flame with a lighter inner flame, filled with a two-tone gradient from
// `tint` at the base to yellow at the tip. Inactive, both parts are flat grey.
import { useId } from 'react';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { accent, color } from '@/lib/design/tokens';

export type FlameGlyphProps = {
  size: number;
  active: boolean;
  tint: string;
};

const OUTER =
  'M12 2c.6 3.2 2.6 4.9 4.3 6.8C18 10.7 19 12.6 19 15a7 7 0 0 1-14 0c0-2.3 1-4.1 2.4-5.6.3 1.6 1.1 2.7 2.3 3.3C9.4 9.1 10.3 5.2 12 2Z';
const INNER = 'M12 12.5c1.9 1.8 3 3.2 3 4.9a3 3 0 0 1-6 0c0-1.4.8-2.6 1.8-3.4.1.8.5 1.3 1.1 1.6-.1-1.1-.1-2 .1-3.1Z';

export function FlameGlyph({ size, active, tint }: FlameGlyphProps) {
  const gradient = `flame-${useId()}`;
  const base = active ? tint : color.gray400;
  const tip = active ? accent.yellow : color.gray400;
  return (
    <Svg testID="streak-flame" width={size} height={size} viewBox="0 0 24 24" accessible={false}>
      <Defs>
        <LinearGradient id={gradient} x1="0" y1="1" x2="0" y2="0">
          <Stop offset="0" stopColor={base} />
          <Stop offset="1" stopColor={tip} />
        </LinearGradient>
      </Defs>
      <Path d={OUTER} fill={`url(#${gradient})`} />
      <Path d={INNER} fill={tip} opacity={active ? 0.9 : 0.5} />
    </Svg>
  );
}
