// Activity — single-select, auto-advances (mirrors the goal screen).
import { useEffect, useRef } from 'react';
import { View, type ImageSourcePropType } from 'react-native';
import { useTranslation } from 'react-i18next';

import { OnbScaffold } from '@/components/onboarding/OnbScaffold';
import { OptionCard } from '@/components/onboarding/OptionCard';
import { useReduceMotion } from '@/lib/design/reduceMotion';
import { haptics } from '@/lib/haptics';
import { usePushOnce } from '@/lib/nav';
import { space } from '@/lib/design/tokens';
import { useOnboardingStore } from '@/lib/stores/onboarding';
import type { ActivityLevel } from '@/lib/types';

// The clay graphics (PHASE4_ROWS.md row 36); Metro picks the @2x or @3x copy.
const LEVELS: readonly { labelKey: string; value: ActivityLevel; image: ImageSourcePropType }[] = [
  { labelKey: 'onboarding.activitySedentary', value: 'sedentary', image: require('../../../assets/onboarding/activity_sitting.png') },
  { labelKey: 'onboarding.activityLight', value: 'light', image: require('../../../assets/onboarding/activity_light.png') },
  { labelKey: 'onboarding.activityModerate', value: 'moderate', image: require('../../../assets/onboarding/activity_moderate.png') },
  { labelKey: 'onboarding.activityVeryActive', value: 'very_active', image: require('../../../assets/onboarding/activity_very_active.png') },
];

export default function ActivityScreen() {
  const { t } = useTranslation();
  const activity = useOnboardingStore((s) => s.activity_level);
  const setActivity = useOnboardingStore((s) => s.setActivity);
  const reduceMotion = useReduceMotion();
  const { pushOnce } = usePushOnce();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const pick = (value: ActivityLevel) => {
    setActivity(value);
    haptics.selection();
    if (timer.current) clearTimeout(timer.current);
    if (reduceMotion) {
      pushOnce('/onboarding/training-days');
      return;
    }
    timer.current = setTimeout(() => pushOnce('/onboarding/training-days'), 300);
  };

  return (
    // Scrolls: with the clay images the four cards are taller than a short screen.
    <OnbScaffold step={2} scroll title={t('onboarding.activityTitle')}>
      <View style={{ gap: space.md }}>
        {LEVELS.map((l, i) => (
          <OptionCard
            key={l.value}
            image={l.image}
            label={t(l.labelKey)}
            selected={activity === l.value}
            onPress={() => pick(l.value)}
            delay={i * 60}
          />
        ))}
      </View>
    </OnbScaffold>
  );
}
