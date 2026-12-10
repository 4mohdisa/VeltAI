// Body type — single-select onboarding step (mirrors goal/activity: pick, fire a
// selection haptic, auto-advance after a beat). Each option carries its
// BodyFigure + a description sub-line, so it uses a small local card instead of
// OptionCard (icon+label only). Reduce Motion → navigate immediately, no delay.
import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { BodyFigure } from '@/components/body/BodyFigure';
import { OnbScaffold } from '@/components/onboarding/OnbScaffold';
import { Pressable } from '@/components/primitives/Pressable';
import { Text } from '@/components/primitives/Text';
import { useReduceMotion } from '@/lib/design/reduceMotion';
import { color, layout, radius, space } from '@/lib/design/tokens';
import { haptics } from '@/lib/haptics';
import { usePushOnce } from '@/lib/nav';
import { useOnboardingStore } from '@/lib/stores/onboarding';
import type { BodyType } from '@/lib/types';

// Fits inside the card's two text lines (46 pt), so the card keeps its height.
const FIGURE_HEIGHT = 44;

const TYPES = [
  { value: 'skinny', labelKey: 'onboarding.bodyType.skinny', descKey: 'onboarding.bodyType.skinnyDesc' },
  {
    value: 'skinny_fat',
    labelKey: 'onboarding.bodyType.skinnyFat',
    descKey: 'onboarding.bodyType.skinnyFatDesc',
  },
  { value: 'average', labelKey: 'onboarding.bodyType.average', descKey: 'onboarding.bodyType.averageDesc' },
  {
    value: 'overweight',
    labelKey: 'onboarding.bodyType.overweight',
    descKey: 'onboarding.bodyType.overweightDesc',
  },
  {
    value: 'muscular',
    labelKey: 'onboarding.bodyType.muscular',
    descKey: 'onboarding.bodyType.muscularDesc',
  },
] as const satisfies readonly { value: BodyType; labelKey: string; descKey: string }[];

function BodyCard({
  bodyType,
  label,
  desc,
  selected,
  onPress,
}: {
  bodyType: BodyType;
  label: string;
  desc: string;
  selected: boolean;
  onPress: () => void;
}) {
  const fg = selected ? color.white : color.label;
  const sub = selected ? color.gray300 : color.secondaryLabel;
  return (
    <Pressable
      onPress={onPress}
      haptic={false}
      minTapTarget={false}
      accessibilityLabel={label}
      // The label overrides the card's text, so the description is read as the hint.
      accessibilityHint={desc}
      accessibilityState={{ selected }}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        width: '100%',
        minHeight: layout.buttonHeight + space.md,
        paddingVertical: space.lg,
        paddingHorizontal: space.xl,
        borderRadius: radius.lg,
        borderWidth: layout.borderWidth,
        borderColor: selected ? color.black : color.gray300,
        backgroundColor: selected ? color.black : color.white,
      }}
    >
      <BodyFigure bodyType={bodyType} size={FIGURE_HEIGHT} tint={fg} />
      <View style={{ flex: 1, gap: space.xs }}>
        <Text variant="bodyBold" color={fg}>
          {label}
        </Text>
        <Text variant="footnote" color={sub}>
          {desc}
        </Text>
      </View>
    </Pressable>
  );
}

export default function BodyTypeScreen() {
  const { t } = useTranslation();
  const bodyType = useOnboardingStore((s) => s.body_type);
  const setBodyType = useOnboardingStore((s) => s.setBodyType);
  const reduceMotion = useReduceMotion();
  const { pushOnce } = usePushOnce();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const pick = (value: BodyType) => {
    setBodyType(value);
    haptics.selection();
    if (timer.current) clearTimeout(timer.current);
    if (reduceMotion) {
      pushOnce('/onboarding/targets');
      return;
    }
    timer.current = setTimeout(() => pushOnce('/onboarding/targets'), 300);
  };

  return (
    <OnbScaffold
      step={9}
      scroll
      title={t('onboarding.bodyType.title')}
      subtitle={t('onboarding.bodyType.subtitle')}
    >
      <View style={{ gap: space.md }}>
        {TYPES.map((type) => (
          <BodyCard
            key={type.value}
            bodyType={type.value}
            label={t(type.labelKey)}
            desc={t(type.descKey)}
            selected={bodyType === type.value}
            onPress={() => pick(type.value)}
          />
        ))}
      </View>
    </OnbScaffold>
  );
}
