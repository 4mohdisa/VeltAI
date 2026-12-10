// Dietary — multi-select pills. "None" is mutually exclusive with the rest:
// picking it clears the others, picking anything else clears "None".
import { useTranslation } from 'react-i18next';

import { OnbScaffold } from '@/components/onboarding/OnbScaffold';
import { Button, MultiSelectField, toggleValue } from '@/components/forms';
import { usePushOnce } from '@/lib/nav';
import { useOnboardingStore } from '@/lib/stores/onboarding';
import { DIETARY, nextDietary } from '@/components/onboarding/dietary';

export default function DietaryScreen() {
  const { t } = useTranslation();
  const dietary = useOnboardingStore((s) => s.dietary_requirements);
  const setDietaryReqs = useOnboardingStore((s) => s.setDietaryReqs);
  const { pushOnce } = usePushOnce();

  // From the picks as they are at the tap, not at the last draw: a second tap before the
  // screen draws again would start from the old list and undo the first.
  const handleChange = (_next: string[], tapped: string) => {
    const picked = useOnboardingStore.getState().dietary_requirements;
    setDietaryReqs(nextDietary(picked, toggleValue<string>(picked, tapped)));
  };

  return (
    <OnbScaffold
      step={5}
      title={t('onboarding.dietary.title')}
      subtitle={t('onboarding.dietary.subtitle')}
      footer={<Button title={t('onboarding.measurements.continue')} onPress={() => pushOnce('/onboarding/preview')} />}
    >
      <MultiSelectField
        options={DIETARY.map((value) => ({ label: t(`onboarding.dietary.options.${value}`), value }))}
        selected={dietary}
        onChange={handleChange}
      />
    </OnbScaffold>
  );
}
