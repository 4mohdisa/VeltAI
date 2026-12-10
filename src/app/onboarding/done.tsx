// Done — brief success beat after a successful onboarding POST, then hands off
// to the main tabs. No back, no progress; this screen is never returned to.
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { OnbScaffold } from '@/components/onboarding/OnbScaffold';
import { showToast } from '@/components/display';
import { Icon } from '@/components/primitives/Icon';
import { Text } from '@/components/primitives/Text';
import { haptics } from '@/lib/haptics';
import { replace } from '@/lib/nav';
import { useReduceMotion } from '@/lib/design/reduceMotion';
import { color, motion, space } from '@/lib/design/tokens';

export default function DoneScreen() {
  const reduceMotion = useReduceMotion();
  const { t } = useTranslation();
  const scale = useSharedValue(reduceMotion ? 1 : 0.8);
  const opacity = useSharedValue(reduceMotion ? 1 : 0);

  // The success beat and the hand-off run once: Reduce Motion is read after the first
  // draw, so they must not depend on it, or the haptic would fire twice.
  useEffect(() => {
    haptics.success();
    // 750ms: the 700ms entrance animation finishes before the hand-off.
    const timer = setTimeout(() => {
      showToast({ message: t('onboarding.done.welcomeToast'), tone: 'success' });
      replace('/(tabs)');
    }, 750);
    return () => clearTimeout(timer);
  }, [t]);

  useEffect(() => {
    scale.value = reduceMotion ? 1 : withTiming(1, { duration: motion.duration.slow });
    opacity.value = reduceMotion ? 1 : withTiming(1, { duration: motion.duration.slow });
  }, [opacity, reduceMotion, scale]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  return (
    <OnbScaffold showBack={false} showProgress={false}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.xl }}>
        <Animated.View style={animStyle}>
          <Icon name="checkmark-circle" size={96} color={color.label} />
        </Animated.View>
        <Text variant="title2" color={color.label} style={{ textAlign: 'center' }}>
          {t('onboarding.done.title')}
        </Text>
      </View>
    </OnbScaffold>
  );
}
