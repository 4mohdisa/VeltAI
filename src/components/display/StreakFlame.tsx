// StreakFlame — the flame next to a streak count, drawn by FlameGlyph (row 40).
// Gently pulses while the streak is active; static when inactive or Reduce
// Motion is on. The flame is the ONE place the streak gets colour: orange
// (energy/calorie family). The streak number itself stays black; the calendar
// grid stays monochrome.
import { useEffect } from 'react';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  useReducedMotion,
  Easing,
} from 'react-native-reanimated';

import { FlameGlyph } from '@/components/display/FlameGlyph';
import { categoryAccent, motion } from '@/lib/design/tokens';

export type StreakFlameProps = {
  size?: number;
  active?: boolean;
  tint?: string;
};

export function StreakFlame({ size = 24, active = true, tint = categoryAccent.streak }: StreakFlameProps) {
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);

  useEffect(() => {
    if (!active || reduceMotion) {
      scale.value = 1;
      return;
    }
    scale.value = withRepeat(
      withTiming(1.14, { duration: motion.duration.slow, easing: Easing.inOut(Easing.ease) }),
      -1,
      true,
    );
  }, [active, reduceMotion, scale]);

  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Animated.View style={animatedStyle}>
      <FlameGlyph size={size} active={active} tint={tint} />
    </Animated.View>
  );
}
