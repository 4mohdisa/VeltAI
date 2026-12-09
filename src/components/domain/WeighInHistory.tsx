// The Goals weigh-in history: every logged weight, newest first, in the user's weight
// unit, with its note under it when it has one. Rows already read stay on screen while
// they are read again, and after that read fails; the skeleton shows only when there is nothing to show yet. It
// shares the weight progress read, so the card above and this list never disagree. Until a
// read has worked the list is not known to be empty, so a failed one shows the failure.
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Skeleton } from '@/components/display';
import { Card } from '@/components/display/Card';
import { LoadFailedNotice } from '@/components/display/LoadFailedNotice';
import { Text } from '@/components/primitives/Text';
import { dayMonth } from '@/lib/data/energyRange';
import type { WeightProgress } from '@/lib/data/weightProgress';
import { color, layout, space } from '@/lib/design/tokens';
import { formatWeight } from '@/lib/units';

export function WeighInHistory({ progress }: { progress: WeightProgress }) {
  const { t } = useTranslation();
  const { weighIns, weighInsRead, status, unit, refetch } = progress;
  const title = (
    <Text variant="label" color={color.secondaryLabel} accessibilityRole="header" style={{ textTransform: 'uppercase', letterSpacing: 1 }}>
      {t('goals.weighIns.title')}
    </Text>
  );

  if (weighIns.length === 0) {
    return (
      <View style={{ gap: space.md }}>
        {title}
        {status === 'loading' ? (
          <Skeleton height={layout.buttonHeight} />
        ) : !weighInsRead ? (
          <LoadFailedNotice message={t('goals.progress.loadFailed')} onRetry={refetch} />
        ) : (
          <Text variant="footnote" color={color.secondaryLabel}>
            {t('goals.weighIns.empty')}
          </Text>
        )}
      </View>
    );
  }

  // The day is read as written, so a string compare orders it; a day's entries keep the order they were read in.
  const newestFirst = [...weighIns].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  return (
    <View style={{ gap: space.md }}>
      {title}
      <Card variant="elevated" style={{ gap: space.md }}>
        {newestFirst.map((weighIn) => (
          <View key={weighIn.id} style={{ gap: space.xs }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.sm }}>
              <Text variant="body" color={color.label} style={{ flex: 1 }}>
                {dayMonth(weighIn.date)}
              </Text>
              <Text variant="bodyMedium" color={color.label}>
                {formatWeight(weighIn.weightKg, unit)}
              </Text>
            </View>
            {weighIn.note ? (
              <Text variant="footnote" color={color.secondaryLabel}>
                {weighIn.note}
              </Text>
            ) : null}
          </View>
        ))}
      </Card>
    </View>
  );
}
