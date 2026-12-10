// Goal — single-select. Tapping a card records the goal, fires a selection
// haptic, and auto-advances after a beat so the selected state is visible first.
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
import type { Goal } from '@/lib/types';

// The clay graphics (PHASE4_ROWS.md row 36); Metro picks the @2x or @3x copy.
const GOALS: readonly { labelKey: string; value: Goal; image: ImageSourcePropType }[] = [
  { labelKey: 'onboarding.goalLose', value: 'lose', image: require('../../../assets/onboarding/goal_lose_weight.png') },
  { labelKey: 'onboarding.goalMuscle', value: 'muscle', image: require('../../../assets/onboarding/goal_build_muscle.png') },
  { labelKey: 'onboarding.goalEatHealthier', value: 'eat_healthier', image: require('../../../assets/onboarding/goal_eat_healthier.png') },
  { labelKey: 'onboarding.goalTrack', value: 'track', image: require('../../../assets/onboarding/goal_track_nutrition.png') },
];

export default function GoalScreen() {
  const { t } = useTranslation();
  const goal = useOnboardingStore((s) => s.goal);
  const setGoal = useOnboardingStore((s) => s.setGoal);
  const reduceMotion = useReduceMotion();
  const { pushOnce } = usePushOnce();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const pick = (value: Goal) => {
    setGoal(value);
    haptics.selection();
    if (timer.current) clearTimeout(timer.current);
    if (reduceMotion) {
      pushOnce('/onboarding/activity');
      return;
    }
    timer.current = setTimeout(() => pushOnce('/onboarding/activity'), 300);
  };

  return (
    // Scrolls: with the clay images the four cards are taller than a short screen.
    <OnbScaffold step={1} scroll title={t('onboarding.goalTitle')}>
      <View style={{ gap: space.md }}>
        {GOALS.map((g, i) => (
          <OptionCard
            key={g.value}
            image={g.image}
            label={t(g.labelKey)}
            selected={goal === g.value}
            onPress={() => pick(g.value)}
            delay={i * 60}
          />
        ))}
      </View>
    </OnbScaffold>
  );
}
