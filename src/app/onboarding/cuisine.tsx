// Cuisine — multi-select 2-col grid of clay image tiles. Drives which foods the
// backend pre-seeds; at least one is required to continue.
import { View } from 'react-native';
import { Image } from 'expo-image';
import { useTranslation } from 'react-i18next';

import { OnbScaffold } from '@/components/onboarding/OnbScaffold';
import { CUISINE_OPTIONS } from '@/components/onboarding/cuisines';
import { Button } from '@/components/forms';
import { Pressable } from '@/components/primitives/Pressable';
import { Text } from '@/components/primitives/Text';
import { haptics } from '@/lib/haptics';
import { usePushOnce } from '@/lib/nav';
import { color, layout, radius, space } from '@/lib/design/tokens';
import { useOnboardingStore } from '@/lib/stores/onboarding';
import type { CuisineType } from '@/lib/types';

export default function CuisineScreen() {
  const { t } = useTranslation();
  const cuisines = useOnboardingStore((s) => s.cuisines);
  const setCuisines = useOnboardingStore((s) => s.setCuisines);
  const { pushOnce } = usePushOnce();

  const toggle = (value: CuisineType) => {
    haptics.selection();
    // Read at the tap, not at the last draw: a second tap before the screen draws again
    // would start from the old list and undo the first.
    const picked = useOnboardingStore.getState().cuisines;
    setCuisines(picked.includes(value) ? picked.filter((c) => c !== value) : [...picked, value]);
  };

  return (
    <OnbScaffold
      step={4}
      scroll
      title={t('onboarding.cuisine.title')}
      subtitle={t('onboarding.cuisine.subtitle')}
      footer={
        <Button
          title={t('onboarding.measurements.continue')}
          disabled={cuisines.length === 0}
          onPress={() => pushOnce('/onboarding/dietary')}
        />
      }
    >
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
        {CUISINE_OPTIONS.map((c) => {
          const selected = cuisines.includes(c.value);
          const label = t(`onboarding.cuisine.options.${c.value}`);
          const fg = selected ? color.white : color.label;
          return (
            <Pressable
              key={c.value}
              onPress={() => toggle(c.value)}
              haptic={false}
              minTapTarget={false}
              accessibilityLabel={label}
              accessibilityState={{ selected }}
              style={{
                width: '47%',
                flexGrow: 1,
                gap: space.xs,
                paddingVertical: space.lg,
                paddingHorizontal: space.lg,
                borderRadius: radius.lg,
                borderWidth: layout.borderWidth,
                borderColor: selected ? color.black : color.gray300,
                backgroundColor: selected ? color.black : color.white,
              }}
            >
              <Image
                source={c.image}
                style={{ width: layout.buttonHeight, height: layout.buttonHeight }}
                contentFit="contain"
                accessible={false}
              />
              <Text variant="bodyMedium" color={fg}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </OnbScaffold>
  );
}
