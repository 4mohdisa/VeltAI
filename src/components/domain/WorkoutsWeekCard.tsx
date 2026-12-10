// WorkoutsWeekCard — the Summary tab's "Workouts" card (V16, SummaryScreen.dc.html):
// this week's session count, the time logged, and a pip per day, green where a
// session was logged. From logged sessions only.
//
// Not built, for cause: the design's "of 5 sessions" (no weekly target was ever
// asked for) and "2,000 kcal burned in the gym" (sessions carry no calories).
// The line under the count says the minutes that were actually recorded instead.
import { View } from 'react-native';
import type { Href } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Card } from '@/components/display/Card';
import { CardHeaderRow } from '@/components/display/CardHeaderRow';
import { Text } from '@/components/primitives/Text';
import { categoryAccent, color, radius, space } from '@/lib/design/tokens';
import { workoutsLine, type WorkoutsWeek } from '@/lib/data/summaryCards';
import { usePushOnce } from '@/lib/nav';

/** The design's day pip: 32pt tall, a 6pt gap, 600 12/16 letters. */
export const PIP_H = 32;
export const PIP_GAP = 6;

export type WorkoutsWeekCardProps = {
  week: WorkoutsWeek;
  loading: boolean;
  error: boolean;
};

export function WorkoutsWeekCard({ week, loading, error }: WorkoutsWeekCardProps) {
  const { t } = useTranslation();
  const { pushOnce } = usePushOnce();
  const line = loading ? t('workoutsWeek.loading') : error ? t('workoutsWeek.loadFailed') : workoutsLine(week);
  const known = !loading && !error;
  return (
    <Card
      variant="elevated"
      onPress={() => pushOnce('/dashboard/training' as Href)}
      accessibilityLabel={known ? `${t('workoutsWeek.a11yLabel', { count: week.sessions })} ${line}.` : `${t('dashboard.workouts')}. ${line}.`}
    >
      <View style={{ gap: space.lg }}>
        <CardHeaderRow title={t('dashboard.workouts')} icon="barbell" tint={categoryAccent.positive} scope={t('dashboard.thisWeek')} chevron />
        <View style={{ gap: 2 }}>
          {known ? (
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.sm }}>
              <Text variant="statLarge" color={color.label}>
                {week.sessions}
              </Text>
              <Text variant="callout" color={color.secondaryLabel}>
                {t('workoutsWeek.sessionUnit', { count: week.sessions })}
              </Text>
            </View>
          ) : null}
          <Text variant="footnote" color={color.secondaryLabel}>
            {line}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', gap: PIP_GAP }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {week.pips.map((p) => {
            const on = known && p.trained;
            return (
              <View
                key={p.date}
                testID={`pip-${p.date}`}
                style={{
                  flex: 1,
                  height: PIP_H,
                  borderRadius: radius.md,
                  backgroundColor: on ? categoryAccent.positive : color.light2,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text
                  variant="caption"
                  color={on ? color.white : color.tertiaryLabel}
                  style={{ fontSize: 12, lineHeight: 16, fontWeight: '600' }}
                >
                  {p.letter}
                </Text>
              </View>
            );
          })}
        </View>
      </View>
    </Card>
  );
}
