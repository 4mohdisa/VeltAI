// Training days — single-select with a preselected default (3 to 4 days), so
// Continue is always enabled. Stored only: no plan input reads it yet.
import { View, type ImageSourcePropType } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/forms';
import { OnbScaffold } from '@/components/onboarding/OnbScaffold';
import { OptionCard } from '@/components/onboarding/OptionCard';
import { haptics } from '@/lib/haptics';
import { usePushOnce } from '@/lib/nav';
import { space } from '@/lib/design/tokens';
import { useOnboardingStore } from '@/lib/stores/onboarding';
import type { TrainingDays } from '@/lib/types';
import { TRAINING_DAYS } from '@/components/onboarding/trainingDays';

// The clay graphics (PHASE4_ROWS.md row 36); Metro picks the @2x or @3x copy.
const IMAGES: Record<TrainingDays, ImageSourcePropType> = {
  days_0: require('../../../assets/onboarding/training_0.png'),
  days_1_2: require('../../../assets/onboarding/training_1_2.png'),
  days_3_4: require('../../../assets/onboarding/training_3_4.png'),
  days_5_plus: require('../../../assets/onboarding/training_5_plus.png'),
};

export default function TrainingDaysScreen() {
  const { t } = useTranslation();
  const trainingDays = useOnboardingStore((s) => s.training_days);
  const setTrainingDays = useOnboardingStore((s) => s.setTrainingDays);
  const { pushOnce } = usePushOnce();

  const pick = (value: TrainingDays) => {
    setTrainingDays(value);
    haptics.selection();
  };

  return (
    // Scrolls: with the clay images the four cards are taller than a short screen.
    <OnbScaffold
      step={3}
      scroll
      title={t('onboarding.trainingDays.title')}
      footer={<Button title={t('onboarding.measurements.continue')} onPress={() => pushOnce('/onboarding/cuisine')} />}
    >
      <View style={{ gap: space.md }}>
        {TRAINING_DAYS.map((value, i) => (
          <OptionCard
            key={value}
            image={IMAGES[value]}
            label={t(`onboarding.trainingDays.options.${value}`)}
            selected={trainingDays === value}
            onPress={() => pick(value)}
            delay={i * 60}
          />
        ))}
      </View>
    </OnbScaffold>
  );
}
