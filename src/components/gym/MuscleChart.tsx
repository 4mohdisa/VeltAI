// MuscleChart — the design file's muscle-focus card, as bars: one full-width row
// per muscle (name, then a track filled in the streak accent), ordered by volume
// so the strongest focus reads first. View-based bars, not SVG: the data is a
// simple per-muscle volume, so a filled bar on a light track needs no drawing
// primitives. Self-contained via useGymPatterns(); degrades to a muted prompt
// when there's not enough data. The header pushes the full muscle-focus screen.
//
// This card shows bars only. The body figure is drawn by BodyFigure.tsx
// (src/components/body) and appears as a heat map on the full muscle-focus screen.
import type { JSX } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Card, CardHeaderRow, LoadFailedNotice, Skeleton } from '@/components/display';
import { Pressable } from '@/components/primitives/Pressable';
import { Text } from '@/components/primitives/Text';
import { useGymPatterns } from '@/lib/data/gymSchedule';
import { useLargeText } from '@/lib/design/dynamicType';
import { categoryAccent, color, radius, space } from '@/lib/design/tokens';
import { formatNumber } from '@/lib/formatting';
import { isGymPatternsShape } from './GymPatternsCard';

/** Every group the map can carry, so an untrained muscle still shows as a gap.
 *  These are `exercise_library.muscle_group_primary` values — the keys the
 *  server's muscle_volume_map is built from. */
export const MUSCLE_GROUPS = [
  'chest',
  'back',
  'shoulders',
  'biceps',
  'triceps',
  'core',
  'glutes',
  'quadriceps',
  'hamstrings',
  'calves',
];

/** Name column width — the design aligns every bar on one left edge. */
const NAME_WIDTH = 84;
const VALUE_WIDTH = 74;
const BAR_HEIGHT = space.sm;

/** 'full_body' → 'Full body'. */
export function muscleLabel(muscle: string): string {
  const words = muscle.replace(/_/g, ' ');
  return words.length > 0 ? words.charAt(0).toUpperCase() + words.slice(1) : words;
}

/** Volume is sets x reps x weight, so it runs into the thousands. Unit-free on
 *  purpose: an exercise logged without a weight contributes sets x reps. Thousands
 *  round on whole hundreds, so a half rounds up (1,150 is 1.2k): toFixed on
 *  volume / 1000 rounds the binary value and showed 1.1k. */
export function formatVolume(volume: number): string {
  if (volume <= 0) return '—';
  // A volume that rounds to 1,000 shows as 1.0k, never as 1000.
  const whole = Math.round(volume);
  return whole >= 1000 ? `${(Math.round(volume / 100) / 10).toFixed(1)}k` : String(whole);
}

/** One muscle row: name, a track filled to its share of the busiest group, and
 *  (on the full screen) the volume itself. Shared by the card and /gym/muscles
 *  so both read as one chart. A screen reader gets the row as one element, the
 *  name with the whole volume, so it never lands on a bare number or a dash.
 *  At large text the fixed columns are dropped, so a long name is not cut off. */
export function MuscleVolumeRow({
  muscle,
  volume,
  max,
  showValue = false,
}: {
  muscle: string;
  volume: number;
  max: number;
  showValue?: boolean;
}): JSX.Element {
  const large = useLargeText();
  const pct = max > 0 ? Math.round((volume / max) * 100) : 0;
  const name = muscleLabel(muscle);
  return (
    <View
      accessible
      accessibilityLabel={showValue ? `${name}, ${formatNumber(volume)}` : name}
      style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: space['2xl'] }}
    >
      <Text
        variant="footnote"
        color={volume > 0 ? color.label : color.tertiaryLabel}
        numberOfLines={large ? undefined : 1}
        style={large ? undefined : { width: NAME_WIDTH }}
      >
        {name}
      </Text>
      {volume > 0 ? (
        <View style={{ flex: 1, height: BAR_HEIGHT, borderRadius: radius.pill, backgroundColor: color.light2 }}>
          <View
            style={{
              width: `${pct}%`,
              height: '100%',
              borderRadius: radius.pill,
              backgroundColor: categoryAccent.streak,
            }}
          />
        </View>
      ) : (
        <Text variant="caption" color={color.tertiaryLabel} style={{ flex: 1 }}>
          —
        </Text>
      )}
      {showValue ? (
        <Text
          variant="footnote"
          color={volume > 0 ? color.label : color.tertiaryLabel}
          numberOfLines={large ? undefined : 1}
          style={large ? undefined : { width: VALUE_WIDTH, textAlign: 'right' }}
        >
          {formatVolume(volume)}
        </Text>
      ) : null}
    </View>
  );
}

export function MuscleChart(): JSX.Element {
  const { t } = useTranslation();
  const { patterns: rawPatterns, loading, isError, refetch } = useGymPatterns();
  const patterns = isGymPatternsShape(rawPatterns) ? rawPatterns : null;
  const map = patterns?.muscle_volume_map;
  const hasData = map != null && Object.keys(map).length > 0;
  // A failed read is not "no workouts": say so instead of the first-use prompt.
  const failed = isError && !hasData;

  // A first read shows the skeleton. A read again after a failed one keeps the notice below.
  if (loading && !failed) {
    return (
      <Card variant="elevated" padded={false} style={{ padding: space.lg }}>
        <View style={{ gap: space.md }}>
          <Skeleton width="50%" height={18} />
          <Skeleton width="90%" height={12} />
          <Skeleton width="70%" height={12} />
        </View>
      </Card>
    );
  }

  if (failed) return <LoadFailedNotice busy={loading} message={t('gym.loadFailed')} onRetry={refetch} />;
  const max = hasData ? Math.max(0, ...Object.values(map)) : 0;
  // Strongest focus first, as the design orders its muscle list.
  const ordered = hasData ? [...MUSCLE_GROUPS].sort((a, b) => (map[b] ?? 0) - (map[a] ?? 0)) : MUSCLE_GROUPS;

  const header = (
    <CardHeaderRow
      title={t('gymMuscles.title')}
      icon="barbell"
      tint={categoryAccent.streak}
      scope={t('muscleChart.scope')}
      chevron={hasData}
    />
  );

  return (
    <Card variant="elevated" padded={false} style={{ padding: space.lg }}>
      <View style={{ gap: space.md }}>
        {/* Only the header is the control (the design's §2.6 header button), so
            VoiceOver still reads each muscle row on the card itself. */}
        {hasData ? (
          <Pressable
            onPress={() => router.push('/gym/muscles')}
            haptic={false}
            accessibilityLabel={t('muscleChart.openLabel')}
          >
            {header}
          </Pressable>
        ) : (
          header
        )}

        {!hasData ? (
          <Text variant="footnote" color={color.secondaryLabel}>
            {t('muscleChart.empty')}
          </Text>
        ) : (
          <View style={{ gap: space.sm }}>
            {ordered.map((muscle) => (
              <MuscleVolumeRow key={muscle} muscle={muscle} volume={map[muscle] ?? 0} max={max} />
            ))}
          </View>
        )}
      </View>
    </Card>
  );
}
