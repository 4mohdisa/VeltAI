// StreakCounter — the hero streak display: animated flame + big number +
// uppercase label. Used on the Profile screen and the streak detail screen.
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { StreakFlame } from '@/components/display/StreakFlame';
import { Text } from '@/components/primitives/Text';
import { color, space } from '@/lib/design/tokens';

export type StreakCounterProps = {
  /** null when the streak is unknown (no read has landed); shows a dash, not 0. */
  days: number | null;
  active?: boolean;
  caption?: string;
};

export function StreakCounter({ days, active = true, caption }: StreakCounterProps) {
  const { t } = useTranslation();
  const label = caption ?? t('gym.dayStreak', { count: days ?? 0 });
  const lit = active && days != null && days > 0;
  const shown = days ?? '—';
  return (
    <View style={{ alignItems: 'center', gap: space.xs }} accessibilityLabel={days == null ? t('gym.streakUnavailable') : `${days} ${label}`}>
      <StreakFlame size={44} active={lit} />
      <Text variant="statLarge" color={lit ? color.label : color.tertiaryLabel}>
        {shown}
      </Text>
      <Text variant="caption" color={color.label} style={{ textTransform: 'uppercase', letterSpacing: 1 }}>
        {label}
      </Text>
    </View>
  );
}
